import Link from "next/link";
import type { Metadata } from "next";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowRight01Icon,
  CloudUploadIcon,
  Search01Icon,
  ShieldKeyIcon,
} from "@hugeicons/core-free-icons";

import { Mark } from "@/components/icons";
import { HeroShader } from "@/components/landing/hero-shader";
import { ProvenanceDemo } from "@/components/landing/provenance-demo";
import { Reveal } from "@/components/reveal";

export const metadata: Metadata = {
  title: "Open your record",
  robots: { index: false, follow: false },
};

const stages = [
  {
    icon: CloudUploadIcon,
    step: "01",
    title: "Empty the folder into it",
    body: "Hundreds of pages at once. Photographs, scans, native PDFs. The original is kept untouched, forever.",
  },
  {
    icon: ShieldKeyIcon,
    step: "02",
    title: "Every value gets anchored",
    body: "A detector marks where the ink is. A value is only kept when its characters match that patch of page.",
  },
  {
    icon: Search01Icon,
    step: "03",
    title: "Ask in plain words",
    body: "Answers arrive with the page attached. When the record does not contain something, it says so.",
  },
];

const limits = [
  "diagnose anything",
  "tell you what a result means",
  "warn about drug interactions",
  "guess at handwriting",
  "train models on your records",
];

export default function LandingPage() {
  return (
    <main className="min-h-dvh bg-ink text-paper">
      <nav className="sticky top-0 z-30 border-b border-paper/10 bg-ink/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <Mark size={18} className="text-marker" />
            <span className="text-[0.9375rem] font-bold tracking-tight lowercase">
              parchi
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Link
              href="/login"
              className="rounded-md px-3.5 py-2 text-[0.8125rem] text-paper/70 transition-colors hover:bg-paper/[0.07] hover:text-paper"
            >
              Sign in
            </Link>
            <Link
              href="/login?intent=start"
              className="rounded-md bg-marker px-4 py-2 text-[0.8125rem] font-medium text-ink transition-opacity hover:opacity-90"
            >
              Open your record
            </Link>
          </div>
        </div>
      </nav>

      <section className="relative overflow-hidden">
        <HeroShader />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-ink/40 via-transparent to-ink" />

        <div className="relative mx-auto max-w-6xl px-5 pt-24 pb-28 sm:pt-32">
          <Reveal>
            <p className="flex flex-wrap items-center gap-2 text-[0.6875rem] tracking-[0.16em] text-paper/45 uppercase">
              A personal health record
              <span className="text-paper/25">/par-chee/</span>
            </p>
            <h1 className="mt-5 max-w-3xl text-[clamp(2.5rem,6.5vw,4.25rem)] leading-[0.98] font-bold tracking-tight uppercase text-balance">
              Every page you were handed,{" "}
              <span className="text-marker">answerable</span>
            </h1>
          </Reveal>

          <Reveal delay={0.08}>
            <p className="mt-7 max-w-xl text-[1.0625rem] leading-relaxed text-paper/60">
              Parchi files a decade of hospital paper, then answers questions about
              it with the exact patch of the page it read from.
            </p>
          </Reveal>

          <Reveal delay={0.14}>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[0.8125rem] text-paper/45">
              {[
                "originals kept, never altered",
                "deleting destroys the key",
                "export everything, any time",
              ].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <span className="size-1 rounded-full bg-marker" />
                  {t}
                </li>
              ))}
            </ul>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/login?intent=start"
                className="inline-flex items-center gap-2 rounded-md bg-marker px-5 py-3 text-[0.9375rem] font-medium text-ink transition-opacity hover:opacity-90"
              >
                Open your record
                <HugeiconsIcon icon={ArrowRight01Icon} size={17} strokeWidth={2} />
              </Link>
              <a
                href="#provenance"
                className="rounded-md border border-paper/20 px-5 py-3 text-[0.9375rem] text-paper/80 transition-colors hover:bg-paper/[0.06] hover:text-paper"
              >
                See how a value is proved
              </a>
            </div>
          </Reveal>
        </div>
      </section>

      <section id="provenance" className="border-t border-paper/10">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <Reveal>
            <div className="flex flex-col gap-3">
              <p className="text-[0.6875rem] tracking-[0.16em] text-paper/45 uppercase">
                Provenance
              </p>
              <h2 className="max-w-xl text-[clamp(1.625rem,3.2vw,2.25rem)] leading-tight font-bold tracking-tight uppercase text-balance">
                A number you can click back to the paper
              </h2>
              <p className="max-w-xl text-[0.9375rem] leading-relaxed text-paper/55">
                Ask one of these against a real report. Anything that cannot be
                traced to a region of a page is thrown away rather than shown.
              </p>
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="mt-10">
              <ProvenanceDemo />
            </div>
          </Reveal>
        </div>
      </section>

      <section className="border-t border-paper/10">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <div className="grid gap-px overflow-hidden rounded-lg border border-paper/10 bg-paper/10 md:grid-cols-3">
            {stages.map(({ icon, step, title, body }, i) => (
              <Reveal key={step} delay={i * 0.06}>
                <div className="flex h-full flex-col gap-4 bg-ink p-6">
                  <div className="flex items-center justify-between">
                    <HugeiconsIcon
                      icon={icon}
                      size={20}
                      strokeWidth={1.5}
                      className="text-marker"
                    />
                    <span className="text-[0.6875rem] tracking-[0.14em] text-paper/30">
                      {step}
                    </span>
                  </div>
                  <h3 className="text-[1.0625rem] font-semibold tracking-tight">
                    {title}
                  </h3>
                  <p className="text-[0.8125rem] leading-relaxed text-paper/50">
                    {body}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-paper/10">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 lg:grid-cols-[1fr_1.1fr]">
          <Reveal>
            <p className="text-[0.6875rem] tracking-[0.16em] text-paper/45 uppercase">
              Not a device
            </p>
            <h2 className="mt-4 text-[clamp(1.5rem,3vw,2rem)] leading-tight font-bold tracking-tight uppercase text-balance">
              It files and cites.
              <br />
              It never interprets.
            </h2>
            <p className="mt-4 max-w-sm text-[0.875rem] leading-relaxed text-paper/50">
              Explaining what a test measures is fine. Saying what a result means
              for a person is not, and never will be.
            </p>
          </Reveal>

          <Reveal delay={0.08}>
            <ul className="divide-y divide-paper/10 overflow-hidden rounded-lg border border-paper/10">
              {limits.map((l) => (
                <li
                  key={l}
                  className="flex items-center gap-3 px-5 py-3.5 text-[0.875rem] text-paper/60"
                >
                  <span className="size-1 shrink-0 rounded-full bg-flag" />
                  Parchi will not {l}.
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      <section className="border-t border-paper/10">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 px-5 py-24 text-center">
          <Reveal>
            <h2 className="max-w-xl text-[clamp(1.75rem,3.6vw,2.5rem)] leading-tight font-bold tracking-tight uppercase text-balance">
              Start with one report
            </h2>
            <p className="mx-auto mt-4 max-w-md text-[0.9375rem] leading-relaxed text-paper/55">
              You do not have to upload ten years of paper today. One page is
              enough to see whether this is worth your trust.
            </p>
            <Link
              href="/login?intent=start"
              className="mt-8 inline-flex items-center gap-2 rounded-md bg-marker px-5 py-3 text-[0.9375rem] font-medium text-ink transition-opacity hover:opacity-90"
            >
              Open your record
              <HugeiconsIcon icon={ArrowRight01Icon} size={17} strokeWidth={2} />
            </Link>
          </Reveal>
        </div>
      </section>

      <footer className="border-t border-paper/10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-[0.75rem] text-paper/35">
          <span>© 2026 Parchi. Being built in India.</span>
          <span>A filing tool, not a diagnostic device.</span>
        </div>
      </footer>
    </main>
  );
}
