import { TRPCError } from "@trpc/server";
import { z } from "zod";

import { protectedProcedure, router } from "@/server/trpc";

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
        .select("id, email, display_name, avatar_seed, created_at")
        .eq("id", ctx.user.id)
        .maybeSingle();
      if (error) fail(error.message);
      return data;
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
        .select("relationship, role, subject:subjects(id, full_name, date_of_birth)")
        .is("revoked_at", null);
      if (error) fail(error.message);
      return data ?? [];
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
            p_full_name: input.fullName,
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
          .select("id, subject_id, status, input_class, page_count, created_at")
          .order("created_at", { ascending: false });
        if (input?.subjectId) q = q.eq("subject_id", input.subjectId);
        const { data, error } = await q;
        if (error) fail(error.message);
        return data ?? [];
      }),

    counts: protectedProcedure.query(async ({ ctx }) => {
      const [docs, people] = await Promise.all([
        ctx.supabase.from("documents").select("id", { count: "exact", head: true }),
        ctx.supabase
          .from("subject_access")
          .select("id", { count: "exact", head: true })
          .is("revoked_at", null),
      ]);
      return {
        documents: docs.count ?? 0,
        people: people.count ?? 0,
        analytes: 0,
        anchored: 0,
      };
    }),
  }),
});

export type AppRouter = typeof appRouter;
