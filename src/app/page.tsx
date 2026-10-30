import Link from "next/link";
import type { Metadata } from "next";

import { BrandLink } from "@/components/landing/brand-link";
import { OpdSlip } from "@/components/landing/opd-slip";

export const metadata: Metadata = {
  title: "Open your record",
  robots: { index: false, follow: false },
};

export default function LandingPage() {
  return (
    <main id="top" className="dotted-field min-h-dvh overflow-x-clip bg-drape text-ink">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5 sm:px-6">
        <BrandLink />
        <Link
          href="/login"
          className="text-[0.8125rem] text-graphite underline-offset-4 transition-colors hover:text-ink hover:underline"
        >
          Sign in
        </Link>
      </header>

      <div className="px-4 pt-6 pb-16 sm:pt-10 sm:pb-24">
        <OpdSlip />
      </div>

      <footer className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-5 pb-8 text-[0.75rem] text-graphite sm:px-6">
        <span>© 2026 Parchi | Being built in India</span>
        <span>A filing tool, not a diagnostic device.</span>
      </footer>
    </main>
  );
}
