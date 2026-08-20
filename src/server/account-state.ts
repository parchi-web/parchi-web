import "server-only";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import { api } from "@/lib/trpc/server";

export type AccountStep = "login" | "onboarding" | "ready";

export type AccountState = {
  step: AccountStep;
  email: string;
  displayName: string | null;
  subjectCount: number;
  resumeStep: number;
};

export function destinationFor(state: AccountState): string {
  if (state.step === "login") return "/login";
  if (state.step === "ready") return "/dashboard";
  return `/onboarding?step=${state.resumeStep}`;
}

export async function resolveAccountState(): Promise<AccountState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      step: "login",
      email: "",
      displayName: null,
      subjectCount: 0,
      resumeStep: 1,
    };
  }

  const trpc = await api();
  const [profile, subjects] = await Promise.all([
    trpc.profile.me(),
    trpc.subjects.list(),
  ]);

  const email = profile?.email ?? user.email ?? "";
  const displayName = profile?.display_name?.trim() || null;
  const finished = Boolean(profile?.onboarded_at);

  if (!finished) {
    return {
      step: "onboarding",
      email,
      displayName,
      subjectCount: subjects.length,
      resumeStep: subjects.length > 0 ? 3 : 1,
    };
  }

  return {
    step: "ready",
    email,
    displayName,
    subjectCount: subjects.length,
    resumeStep: 3,
  };
}

export async function requireReady(): Promise<AccountState> {
  const state = await resolveAccountState();
  if (state.step !== "ready") redirect(destinationFor(state));
  return state;
}

export async function requireIncomplete(): Promise<AccountState> {
  const state = await resolveAccountState();
  if (state.step === "login") redirect("/login?next=/onboarding");
  if (state.step === "ready") redirect("/dashboard");
  return state;
}
