import { Suspense } from "react";
import type { Metadata } from "next";

import { requireIncomplete } from "@/server/account-state";
import { Mark } from "@/components/icons";
import { LoginCover } from "@/components/login-cover";
import { OnboardingFlow } from "./onboarding-flow";

export const metadata: Metadata = {
  title: "Set up",
  robots: { index: false, follow: false },
};

export default async function OnboardingPage() {
  const account = await requireIncomplete();

  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <section className="relative hidden overflow-hidden bg-ink lg:flex lg:flex-col lg:justify-between">
        <LoginCover />
        <div className="relative flex items-center gap-2.5 p-10 text-paper">
          <Mark size={20} className="text-marker" />
          <span className="text-[1.0625rem] font-bold tracking-tight lowercase">
            parchi
          </span>
        </div>
        <div className="relative p-10">
          <h2 className="max-w-md text-[clamp(1.75rem,3vw,2.375rem)] leading-[1.08] font-bold tracking-tight text-paper uppercase text-balance">
            Nothing is read
            <br />
            until you say so.
          </h2>
          <p className="mt-5 max-w-sm text-[0.9375rem] leading-relaxed text-paper/55">
            Three short steps, then the folder is yours to fill.
          </p>
        </div>
      </section>

      <section className="flex items-center justify-center bg-drape px-6 py-12">
        <Suspense fallback={<div className="h-96 w-full max-w-md" />}>
          <OnboardingFlow
            email={account.email}
            displayName={account.displayName ?? ""}
            startStep={account.resumeStep}
            subjectCount={account.subjectCount}
          />
        </Suspense>
      </section>
    </main>
  );
}
