import type { SupabaseClient } from "@supabase/supabase-js";
import { TRPCError } from "@trpc/server";
import { z } from "zod";

import { protectedProcedure, router } from "@/server/trpc";
import { decryptName, encryptName, nameHash } from "@/server/crypto";
import { MAX_BYTES, isAccepted, measure } from "@/server/intake";
import type { Coverage, Summary, Trends } from "@/server/coverage";
import { fitEarlier } from "@/server/ask-ai";
import { answerQuestion, answerWithoutRecords, type AskResult } from "@/server/ask-record";
import {
  ExtractionUnavailable,
  extract,
  type ExtractionResult,
} from "@/server/extraction";

const askInput = z.object({
  subjectId: z.string().uuid(),
  chatId: z.string().uuid().nullable().default(null),
  question: z.string().trim().min(1).max(500),
});

async function earlierTurns(db: SupabaseClient, chatId: string | null) {
  if (!chatId) return [];
  const { data } = await db
    .from("ask_turns")
    .select("question, result")
    .eq("chat_id", chatId)
    .order("created_at", { ascending: false })
    .limit(EARLIER_TURNS);
  return fitEarlier(
    [...(data ?? [])].reverse().map((row) => {
      const past = row.result as AskResult;
      return {
        question: row.question as string,
        answer: past.source === "ai" ? [past.headline, past.general].filter(Boolean).join(" ") : "",
        quotesRecords: past.citations.length > 0,
      };
    }),
  );
}

async function aiConsentGiven(db: SupabaseClient, userId: string) {
  const { data } = await db.from("profiles").select("ai_consent_at").eq("id", userId).maybeSingle();
  return Boolean(data?.ai_consent_at);
}

async function saveTurn(
  db: SupabaseClient,
  userId: string,
  input: { subjectId: string; chatId: string | null; question: string },
  result: AskResult,
) {
  let chatId = input.chatId;
  if (!chatId) {
    const { data } = await db
      .from("ask_chats")
      .insert({ subject_id: input.subjectId, profile_id: userId, title: input.question.slice(0, 80) })
      .select("id")
      .maybeSingle();
    chatId = (data?.id as string | undefined) ?? null;
  }
  if (!chatId) return null;

  const { error } = await db.from("ask_turns").insert({
    chat_id: chatId,
    question: input.question,
    result,
    document_ids: [...new Set(result.citations.map((c) => c.documentId))],
  });
  if (error) console.warn("ask: turn not saved");
  await db.from("ask_chats").update({ updated_at: new Date().toISOString() }).eq("id", chatId);
  return chatId;
}

const EARLIER_TURNS = 40;

const RECENT_CHATS = 30;

const VERDICTS = ["correct", "wrong", "missed"] as const;

export type CorrectionRate = {
  reportsReviewed: number;
  readingsReviewed: number;
  corrections: number;
  perReport: number | null;
  target: number;
  byFault: {
    wrong: number;
    missed: number;
  };
};

const RELATIONSHIPS = [
  "self",
  "parent",
  "spouse",
  "child",
  "sibling",
  "other",
] as const;

function fail(message: string): never {
  throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message });
}

export const appRouter = router({
  profile: router({
    me: protectedProcedure.query(async ({ ctx }) => {
      const { data, error } = await ctx.supabase
        .from("profiles")
        .select("id, email, display_name, avatar_seed, onboarded_at, created_at")
        .eq("id", ctx.user.id)
        .maybeSingle();
      if (error) fail(error.message);
      return data;
    }),

    aiConsent: protectedProcedure.query(async ({ ctx }) => {
      const { data, error } = await ctx.supabase
        .from("profiles")
        .select("ai_consent_at")
        .eq("id", ctx.user.id)
        .maybeSingle();
      if (error) return { given: false };
      return { given: Boolean(data?.ai_consent_at) };
    }),

    setAiConsent: protectedProcedure
      .input(z.object({ given: z.boolean() }))
      .mutation(async ({ ctx, input }) => {
        const { error } = await ctx.supabase
          .from("profiles")
          .update({ ai_consent_at: input.given ? new Date().toISOString() : null })
          .eq("id", ctx.user.id);
        if (error) fail(error.message);
        return { given: input.given };
      }),

    completeOnboarding: protectedProcedure
      .input(z.object({ displayName: z.string().trim().min(1).max(80) }))
      .mutation(async ({ ctx, input }) => {
        const { error } = await ctx.supabase.rpc("complete_onboarding", {
          p_display_name: input.displayName,
        });
        if (error) fail(error.message);
        return { ok: true };
      }),

    setDisplayName: protectedProcedure
      .input(z.object({ displayName: z.string().trim().min(1).max(80) }))
      .mutation(async ({ ctx, input }) => {
        const { error } = await ctx.supabase
          .from("profiles")
          .update({ display_name: input.displayName })
          .eq("id", ctx.user.id);
        if (error) fail(error.message);
        return { ok: true };
      }),
  }),

  subjects: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      const { data, error } = await ctx.supabase
        .from("subject_access")
        .select("relationship, role, subject:subjects(id, name_enc, date_of_birth)")
        .is("revoked_at", null);
      if (error) fail(error.message);

      return (data ?? []).map((row) => {
        const subject = row.subject as unknown as {
          id: string;
          name_enc: string | null;
          date_of_birth: string | null;
        } | null;
        return {
          relationship: row.relationship,
          role: row.role,
          subject: subject
            ? {
                id: subject.id,
                fullName: subject.name_enc ? decryptName(subject.name_enc) : "",
                dateOfBirth: subject.date_of_birth,
              }
            : null,
        };
      });
    }),

    create: protectedProcedure
      .input(
        z.object({
          fullName: z.string().trim().min(1).max(120),
          relationship: z.enum(RELATIONSHIPS),
          dateOfBirth: z
            .string()
            .regex(/^\d{4}-\d{2}-\d{2}$/)
            .optional(),
        }),
      )
      .mutation(async ({ ctx, input }) => {
        const { data, error } = await ctx.supabase.rpc(
          "create_subject_with_access",
          {
            p_name_hash: nameHash(input.fullName),
            p_name_enc: encryptName(input.fullName.trim()),
            p_relationship: input.relationship,
            p_date_of_birth: input.dateOfBirth ?? null,
          },
        );
        if (error) fail(error.message);
        return { id: data as string };
      }),
  }),

  chats: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      const { data, error } = await ctx.supabase
        .from("ask_chats")
        .select("id, title, updated_at")
        .order("updated_at", { ascending: false })
        .limit(RECENT_CHATS);
      if (error) return [];
      return (data ?? []) as { id: string; title: string; updated_at: string }[];
    }),

    get: protectedProcedure
      .input(z.object({ chatId: z.string().uuid() }))
      .query(async ({ ctx, input }) => {
        const { data: chat } = await ctx.supabase
          .from("ask_chats")
          .select("id, subject_id")
          .eq("id", input.chatId)
          .maybeSingle();
        if (!chat) return null;

        const { data: turns, error } = await ctx.supabase
          .from("ask_turns")
          .select("id, question, result")
          .eq("chat_id", input.chatId)
          .order("created_at", { ascending: true });
        if (error) fail(error.message);

        return {
          id: chat.id as string,
          subjectId: chat.subject_id as string,
          turns: (turns ?? []).map((t) => ({
            id: t.id as string,
            question: t.question as string,
            result: t.result as AskResult,
          })),
        };
      }),

    remove: protectedProcedure
      .input(z.object({ chatId: z.string().uuid() }))
      .mutation(async ({ ctx, input }) => {
        const { error } = await ctx.supabase.from("ask_chats").delete().eq("id", input.chatId);
        if (error) fail(error.message);
        return { ok: true };
      }),
  }),

  documents: router({
    coverage: protectedProcedure
      .input(z.object({ subjectId: z.string().uuid() }))
      .query(async ({ ctx, input }) => {
        const { data, error } = await ctx.supabase.rpc("subject_coverage", {
          p_subject_id: input.subjectId,
        });
        if (error) fail(error.message);
        return data as Coverage;
      }),

    summary: protectedProcedure
      .input(z.object({ subjectId: z.string().uuid() }))
      .query(async ({ ctx, input }) => {
        const { data, error } = await ctx.supabase.rpc("subject_summary", {
          p_subject_id: input.subjectId,
        });
        if (error) fail(error.message);
        return data as Summary;
      }),

    askFirst: protectedProcedure
      .input(askInput)
      .mutation(async ({ ctx, input }) => {
        const earlier = await earlierTurns(ctx.supabase, input.chatId);
        const given = await aiConsentGiven(ctx.supabase, ctx.user.id);
        const result = await answerWithoutRecords(
          ctx.supabase,
          input.subjectId,
          input.question,
          earlier,
          given,
        );
        if (!result) return { needsRecords: true as const };
        const chatId = await saveTurn(ctx.supabase, ctx.user.id, input, result);
        return { needsRecords: false as const, chatId, result };
      }),

    ask: protectedProcedure
      .input(askInput)
      .mutation(async ({ ctx, input }) => {
        const earlier = await earlierTurns(ctx.supabase, input.chatId);
        const given = await aiConsentGiven(ctx.supabase, ctx.user.id);

        let result: AskResult;
        try {
          result = await answerQuestion(ctx.supabase, input.subjectId, input.question, earlier, given);
        } catch (err) {
          fail(err instanceof Error ? err.message : "That could not be searched.");
        }

        const chatId = await saveTurn(ctx.supabase, ctx.user.id, input, result);
        return { chatId, result };
      }),

    trends: protectedProcedure
      .input(z.object({ subjectId: z.string().uuid() }))
      .query(async ({ ctx, input }) => {
        const { data, error } = await ctx.supabase.rpc("subject_trends", {
          p_subject_id: input.subjectId,
        });
        if (error) fail(error.message);
        return data as Trends;
      }),

    list: protectedProcedure
      .input(z.object({ subjectId: z.string().uuid().optional() }).optional())
      .query(async ({ ctx, input }) => {
        let q = ctx.supabase
          .from("documents")
          .select(
            "id, subject_id, status, input_class, kind, facility_verbatim, doctor_verbatim, observed_on, page_count, byte_size, content_type, rejected_reason, admitted_at, created_at, document_extractions(quality), value_reviews(verdict)",
          )
          .order("created_at", { ascending: false });
        if (input?.subjectId) q = q.eq("subject_id", input.subjectId);
        const { data, error } = await q;
        if (error) fail(error.message);
        return data ?? [];
      }),

    counts: protectedProcedure.query(async ({ ctx }) => {
      const [docs, people, anchored] = await Promise.all([
        ctx.supabase.from("documents").select("id", { count: "exact", head: true }),
        ctx.supabase
          .from("subject_access")
          .select("id", { count: "exact", head: true })
          .is("revoked_at", null),
        ctx.supabase
          .from("documents")
          .select("id", { count: "exact", head: true })
          .not("admitted_at", "is", null),
      ]);
      return {
        documents: docs.count ?? 0,
        people: people.count ?? 0,
        analytes: 0,
        anchored: anchored.count ?? 0,
      };
    }),

    budget: protectedProcedure.query(async ({ ctx }) => {
      const { data, error } = await ctx.supabase.rpc("current_page_budget");
      if (error) fail(error.message);
      const row = (Array.isArray(data) ? data[0] : data) as {
        used: number;
        pages_per_month: number;
        pages_per_document: number;
        remaining: number;
        period_end: string;
      } | null;
      if (!row) fail("Could not read the page budget.");
      return {
        used: row.used,
        perMonth: row.pages_per_month,
        perDocument: row.pages_per_document,
        remaining: row.remaining,
        resetsAt: row.period_end,
      };
    }),

    register: protectedProcedure
      .input(
        z.object({
          subjectId: z.string().uuid(),
          filenameHash: z.string().regex(/^[0-9a-f]{64}$/),
          byteSize: z.number().int().positive().max(MAX_BYTES),
          contentType: z.string().refine(isAccepted, "Unsupported file type"),
        }),
      )
      .mutation(async ({ ctx, input }) => {
        const { data: id, error } = await ctx.supabase.rpc("register_document", {
          p_subject_id: input.subjectId,
          p_filename_hash: input.filenameHash,
          p_byte_size: input.byteSize,
          p_content_type: input.contentType,
        });
        if (error) fail(error.message);

        const path = `${input.subjectId}/${id as string}`;
        const { data: signed, error: signError } = await ctx.supabase.storage
          .from("records")
          .createSignedUploadUrl(path);

        if (signError) {
          await ctx.supabase.rpc("discard_document", {
            p_document_id: id as string,
          });
          fail(signError.message);
        }

        return {
          documentId: id as string,
          path,
          token: signed!.token,
        };
      }),

    admit: protectedProcedure
      .input(z.object({ documentId: z.string().uuid() }))
      .mutation(async ({ ctx, input }) => {
        const { data: doc, error: docError } = await ctx.supabase
          .from("documents")
          .select("id, storage_path, content_type")
          .eq("id", input.documentId)
          .maybeSingle();
        if (docError) fail(docError.message);
        if (!doc) throw new TRPCError({ code: "NOT_FOUND" });

        const { data: blob, error: dlError } = await ctx.supabase.storage
          .from("records")
          .download(doc.storage_path);
        if (dlError || !blob) fail(dlError?.message ?? "The upload did not arrive.");

        const measured = await measure(await blob.arrayBuffer(), doc.content_type);

        if (!measured.ok) {
          await ctx.supabase.storage.from("records").remove([doc.storage_path]);
          await ctx.supabase.rpc("discard_document", {
            p_document_id: input.documentId,
          });
          return { admitted: false as const, reason: measured.reason };
        }

        const { data, error } = await ctx.supabase.rpc("admit_document", {
          p_document_id: input.documentId,
          p_page_count: measured.pages,
          p_input_class: measured.inputClass,
        });
        if (error) fail(error.message);

        const row = (Array.isArray(data) ? data[0] : data) as {
          admitted: boolean;
          reason: string | null;
          remaining: number;
        };

        if (!row.admitted) {
          await ctx.supabase.storage.from("records").remove([doc.storage_path]);
        }

        return {
          admitted: row.admitted,
          reason: row.reason ?? undefined,
          pages: measured.pages,
          remaining: row.remaining,
        };
      }),

    extract: protectedProcedure
      .input(z.object({ documentId: z.string().uuid() }))
      .mutation(async ({ ctx, input }) => {
        const { data: doc, error: docError } = await ctx.supabase
          .from("documents")
          .select("id, storage_path, content_type, admitted_at")
          .eq("id", input.documentId)
          .maybeSingle();
        if (docError) fail(docError.message);
        if (!doc) throw new TRPCError({ code: "NOT_FOUND" });
        if (!doc.admitted_at) {
          throw new TRPCError({
            code: "PRECONDITION_FAILED",
            message: "That document has not been admitted yet.",
          });
        }

        const { data: blob, error: dlError } = await ctx.supabase.storage
          .from("records")
          .download(doc.storage_path);
        if (dlError || !blob) fail(dlError?.message ?? "The document could not be read back.");

        let result: ExtractionResult;
        try {
          result = await extract(blob, `${doc.id}.pdf`, doc.content_type);
        } catch (err) {
          const message =
            err instanceof Error ? err.message : "The engine could not read this document.";

          await ctx.supabase.rpc("record_extraction_failure", {
            p_document_id: input.documentId,
            p_engine_version: "unknown",
            p_failure: message,
          });

          if (err instanceof ExtractionUnavailable) {
            throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message });
          }
          return { read: false as const, reason: message };
        }

        const { data, error } = await ctx.supabase.rpc("record_extraction", {
          p_document_id: input.documentId,
          p_engine_version: result.engineVersion,
          p_input_class: result.inputClass,
          p_page_count: result.completeness.pageCount,
          p_pages_with_text: result.completeness.pagesWithText,
          p_coverage: result.completeness.coverage,
          p_parsers_agree: result.completeness.parsersAgree,
          p_page_count_by_parser: result.completeness.pageCountByParser,
          p_disagreements: result.completeness.disagreements,
          p_values: result.values,
          p_observed_on: result.observedOn,
          p_dates: result.dates,
          p_unread: result.unread,
          p_refused: result.refused.length,
          p_kind: result.kind,
          p_kind_cues: result.kindCues,
          p_facility: result.facility,
          p_doctor: result.doctor,
          p_quality: result.quality.grade,
          p_quality_reasons: result.quality.reasons,
        });
        if (error) fail(error.message);

        const row = (Array.isArray(data) ? data[0] : data) as {
          admitted: number;
          status: string;
        };

        return {
          read: true as const,
          values: row.admitted,
          status: row.status,
          coverage: result.completeness.coverage,
          refused: result.refused.length,
        };
      }),

    viewUrl: protectedProcedure
      .input(z.object({ documentId: z.string().uuid() }))
      .query(async ({ ctx, input }) => {
        const { data: doc, error: docError } = await ctx.supabase
          .from("documents")
          .select("storage_path, content_type")
          .eq("id", input.documentId)
          .maybeSingle();
        if (docError) fail(docError.message);
        if (!doc) throw new TRPCError({ code: "NOT_FOUND" });

        const { data, error } = await ctx.supabase.storage
          .from("records")
          .createSignedUrl(doc.storage_path, 300);
        if (error) fail(error.message);

        return { url: data.signedUrl, contentType: doc.content_type };
      }),

    extraction: protectedProcedure
      .input(z.object({ documentId: z.string().uuid() }))
      .query(async ({ ctx, input }) => {
        const [doc, report, values, unread, reviews] = await Promise.all([
          ctx.supabase
            .from("documents")
            .select(
              "status, observed_on, date_is_ambiguous, kind, kind_cues, facility_verbatim, doctor_verbatim",
            )
            .eq("id", input.documentId)
            .maybeSingle(),
          ctx.supabase
            .from("document_extractions")
            .select(
              "engine_version, input_class, page_count, pages_with_text, coverage, parsers_agree, disagreements, values_admitted, values_refused, lines_unread, failure, extracted_at, quality, quality_reasons",
            )
            .eq("document_id", input.documentId)
            .maybeSingle(),
          ctx.supabase
            .from("extracted_values")
            .select(
              "id, analyte_verbatim, value_verbatim, unit_verbatim, range_verbatim, page_index, anchor_x, anchor_y, anchor_w, anchor_h",
            )
            .eq("document_id", input.documentId)
            .order("page_index", { ascending: true }),
          ctx.supabase
            .from("unread_lines")
            .select("id, text_verbatim, page_index, box_x, box_y, box_w, box_h")
            .eq("document_id", input.documentId)
            .order("page_index", { ascending: true }),
          ctx.supabase
            .from("value_reviews")
            .select(
              "verdict, read_analyte, read_value, line_verbatim, page_index",
            )
            .eq("document_id", input.documentId),
        ]);

        if (report.error) fail(report.error.message);
        if (values.error) fail(values.error.message);
        if (reviews.error) fail(reviews.error.message);

        return {
          status: doc.data?.status ?? null,
          observedOn: doc.data?.observed_on ?? null,
          dateIsAmbiguous: doc.data?.date_is_ambiguous ?? false,
          kind: doc.data?.kind ?? null,
          kindCues: doc.data?.kind_cues ?? [],
          facility: doc.data?.facility_verbatim ?? "",
          doctor: doc.data?.doctor_verbatim ?? "",
          report: report.data,
          values: values.data ?? [],
          unread: unread.data ?? [],
          reviews: reviews.data ?? [],
        };
      }),

    review: protectedProcedure
      .input(
        z.object({
          documentId: z.string().uuid(),
          verdict: z.enum(VERDICTS),
          pageIndex: z.number().int().min(0),
          readAnalyte: z.string().max(400).default(""),
          readValue: z.string().max(200).default(""),
          lineVerbatim: z.string().max(2000).default(""),
        }),
      )
      .mutation(async ({ ctx, input }) => {
        const { data, error } = await ctx.supabase.rpc("record_review", {
          p_document_id: input.documentId,
          p_verdict: input.verdict,
          p_page_index: input.pageIndex,
          p_read_analyte: input.readAnalyte,
          p_read_value: input.readValue,
          p_line_verbatim: input.lineVerbatim,
        });
        if (error) fail(error.message);
        return { id: data as string };
      }),

    withdrawReview: protectedProcedure
      .input(
        z.object({
          documentId: z.string().uuid(),
          pageIndex: z.number().int().min(0),
          readAnalyte: z.string().max(400).default(""),
          readValue: z.string().max(200).default(""),
          lineVerbatim: z.string().max(2000).default(""),
        }),
      )
      .mutation(async ({ ctx, input }) => {
        const { error } = await ctx.supabase.rpc("withdraw_review", {
          p_document_id: input.documentId,
          p_page_index: input.pageIndex,
          p_read_analyte: input.readAnalyte,
          p_read_value: input.readValue,
          p_line_verbatim: input.lineVerbatim,
        });
        if (error) fail(error.message);
        return { ok: true };
      }),

    correctionRate: protectedProcedure.query(async ({ ctx }) => {
      const { data, error } = await ctx.supabase.rpc("correction_rate");
      if (error) fail(error.message);
      return data as CorrectionRate;
    }),

    discard: protectedProcedure
      .input(z.object({ documentId: z.string().uuid() }))
      .mutation(async ({ ctx, input }) => {
        const { data: doc, error: docError } = await ctx.supabase
          .from("documents")
          .select("storage_path")
          .eq("id", input.documentId)
          .maybeSingle();
        if (docError) fail(docError.message);
        if (!doc) throw new TRPCError({ code: "NOT_FOUND" });

        await ctx.supabase.storage.from("records").remove([doc.storage_path]);
        const { error } = await ctx.supabase.rpc("discard_document", {
          p_document_id: input.documentId,
        });
        if (error) fail(error.message);
        return { ok: true };
      }),
  }),
});

export type AppRouter = typeof appRouter;
