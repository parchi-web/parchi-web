import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";

import { Mark } from "@/components/icons";
import { DitherGradient } from "@/components/dither-kit/gradient";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <section className="relative hidden overflow-hidden bg-ink lg:flex lg:flex-col lg:justify-between">
        <DitherGradient
          from={73}
          to="transparent"
          direction="up"
          cell={3}
          opacity={0.34}
          bloom="low"
          className="pointer-events-none absolute inset-0"
        />
        <DitherGradient
          from={140}
          to="transparent"
          direction="right"
          cell={5}
          opacity={0.16}
          className="pointer-events-none absolute inset-0"
        />

        <Link
          href="/"
          className="relative flex w-fit items-center gap-2.5 p-10 text-paper"
        >
          <Mark size={20} className="text-marker" />
          <span className="text-[1.0625rem] font-bold tracking-tight lowercase">
            parchi
          </span>
        </Link>

        <div className="relative p-10">
          <h2 className="max-w-md text-[clamp(1.75rem,3vw,2.375rem)] leading-[1.08] font-bold tracking-tight text-paper uppercase text-balance">
            Everything you were
            <br />
            handed, in one place.
          </h2>
          <p className="mt-5 max-w-sm text-[0.9375rem] leading-relaxed text-paper/55">
            Sign in to open the record. Nothing is read, filed or extracted
            without you.
          </p>
        </div>
      </section>

      <section className="flex flex-col bg-drape">
        <div className="flex items-center justify-between p-5 lg:hidden">
          <Link href="/" className="flex items-center gap-2.5">
            <Mark size={18} />
            <span className="text-[0.9375rem] font-bold tracking-tight lowercase">
              parchi
            </span>
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center px-6 py-12">
          <div className="w-full max-w-sm">
            <div className="flex flex-col gap-2">
              <h1 className="text-[1.5rem] leading-tight font-semibold tracking-tight">
                Open your record
              </h1>
              <p className="text-[0.8125rem] leading-relaxed text-graphite">
                Sign in, or make an account. Same code either way.
              </p>
            </div>

            <div className="mt-8">
              <Suspense fallback={<div className="h-56" />}>
                <LoginForm />
              </Suspense>
            </div>
          </div>
        </div>

        <p className="px-6 pb-8 text-center text-[0.75rem] text-pencil">
          A filing tool, not a diagnostic device.
        </p>
      </section>
    </main>
  );
}
