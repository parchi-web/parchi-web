import { TRPCError } from "@trpc/server";
import { z } from "zod";

import { protectedProcedure, router } from "@/server/trpc";
import { decryptName, encryptName, nameHash } from "@/server/crypto";
import { MAX_BYTES, isAccepted, measure } from "@/server/intake";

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

  documents: router({
    list: protectedProcedure
      .input(z.object({ subjectId: z.string().uuid().optional() }).optional())
      .query(async ({ ctx, input }) => {
        let q = ctx.supabase
          .from("documents")
          .select(
            "id, subject_id, status, input_class, page_count, byte_size, content_type, rejected_reason, admitted_at, created_at",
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

    /**
     * Reserves the row and hands back a one time upload URL. The object key is
     * derived server side so the client cannot pick where bytes land, and the
     * filename never leaves the browser in the clear.
     */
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

    /**
     * Runs after the bytes are in storage. Counts pages, then spends the budget.
     * A document that cannot be paid for is rejected whole rather than read in
     * part, because a half read document is the omission failure this product
     * exists to avoid.
     */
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
