import Link from "next/link";
import type { Metadata } from "next";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";

import { Mark } from "@/components/icons";
import { Bracket, Frame, Lattice, Marker, RuleY } from "@/components/landing/chrome";
import { AnchorDiagram } from "@/components/landing/anchor-diagram";
import { FolderTimeline } from "@/components/landing/folder-timeline";
import { ProvenanceDemo } from "@/components/landing/provenance-demo";
import { Reveal } from "@/components/reveal";

export const metadata: Metadata = {
  title: "Open your record",
  robots: { index: false, follow: false },
};

const claims = [
  {
    title: "Nothing is stored as a guess.",
    body: "A value is kept only when its characters are found in the ink the detector marked. Everything else is discarded rather than shown to you.",
  },
  {
    title: "The paper stays the authority.",
    body: "Originals are never altered. Corrections append beside the first reading, so the record can always be audited backwards.",
  },
  {
    title: "Absence is an answer.",
    body: "When the folder does not contain something, Parchi says so plainly instead of estimating a number it never read.",
  },
];

const limits = [
  "diagnose anything",
  "say what a result means for you",
  "warn about drug interactions",
  "read handwriting without asking",
  "train models on your records",
];

export default function LandingPage() {
  return (
    <main className="min-h-dvh bg-paper text-ink">
      <header className="sticky top-0 z-40 border-b border-ink/10 bg-paper/85 backdrop-blur-md">
        <Frame>
          <div className="flex h-16 items-center justify-between">
            <Link
              href="/"
              aria-label="Parchi, home"
              className="flex items-center gap-2.5 rounded-sm transition-opacity hover:opacity-70"
            >
              <Mark size={17} />
              <span className="text-[0.9375rem] font-bold tracking-tight lowercase">
                parchi
              </span>
              <span className="hidden text-[0.6875rem] tracking-[0.14em] text-pencil sm:inline">
                /par-chee/
              </span>
            </Link>
            <div className="flex items-center gap-1.5">
              <Link
                href="/login"
                className="rounded-sm px-3.5 py-2 text-[0.8125rem] text-graphite transition-colors hover:text-ink"
              >
                Sign in
              </Link>
              <Link
                href="/login?intent=start"
                className="rounded-sm bg-ink px-4 py-2 text-[0.8125rem] text-paper transition-opacity hover:opacity-90"
              >
                Open your record
              </Link>
            </div>
          </div>
        </Frame>
      </header>

      <Frame className="border-b border-ink/10">
        <div className="py-20 sm:py-28">
          <Reveal>
            <Bracket className="text-pencil">
              A personal health record
              <HugeiconsIcon icon={ArrowRight01Icon} size={12} strokeWidth={2} />
            </Bracket>
            <h1 className="mt-7 max-w-4xl text-[clamp(2.5rem,6.4vw,4.5rem)] leading-[0.96] font-bold tracking-[-0.03em] text-balance">
              Ten years of hospital paper,
              <br />
              answerable to the page.
            </h1>
          </Reveal>
        </div>

        <RuleY />

        <div className="grid gap-10 py-12 lg:grid-cols-[1.1fr_1fr]">
          <Reveal delay={0.06}>
            <p className="max-w-lg text-[1.0625rem] leading-relaxed text-graphite">
              Parchi files the folder you are already carrying, then answers
              questions about it with the exact patch of the page it read from,
              so a caregiver never has to take a number on trust.
            </p>
          </Reveal>

          <Reveal delay={0.12}>
            <div className="flex flex-col gap-4 lg:border-l lg:border-ink/10 lg:pl-10">
              <Bracket className="text-pencil">
                <Marker className="mr-1" />
                Start with one report
              </Bracket>
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/login?intent=start"
                  className="inline-flex items-center gap-2 rounded-sm bg-ink px-5 py-3 text-[0.9375rem] text-paper transition-opacity hover:opacity-90"
                >
                  Open your record
                  <HugeiconsIcon icon={ArrowRight01Icon} size={16} strokeWidth={2} />
                </Link>
                <a
                  href="#proof"
                  className="rounded-sm border border-ink/15 px-5 py-3 text-[0.9375rem] transition-colors hover:bg-ink/[0.04]"
                >
                  See a value proved
                </a>
              </div>
              <p className="text-[0.75rem] leading-relaxed text-pencil">
                Paid by you, never by an insurer. Export everything, any time.
              </p>
            </div>
          </Reveal>
        </div>
      </Frame>

      <Frame className="border-b border-ink/10">
        <div className="grid gap-14 py-20 lg:grid-cols-[1fr_1.05fr] lg:gap-20">
          <Reveal>
            <FolderTimeline />
          </Reveal>
          <Reveal delay={0.08}>
            <div className="flex h-full flex-col justify-center gap-8 lg:border-l lg:border-ink/10 lg:pl-16">
              <div className="flex flex-col gap-3">
                <Bracket className="text-pencil">What it costs today</Bracket>
                <p className="text-[1.0625rem] leading-relaxed text-graphite">
                  A caregiver photographs that pile at a hospital counter, on a
                  phone, minutes before a consultation, and still cannot answer
                  the one question the doctor asks.
                </p>
              </div>
              <ul className="flex flex-col divide-y divide-ink/10 border-y border-ink/10">
                {[
                  ["Reports in the folder", "26"],
                  ["Labs they came from", "4"],
                  ["Years covered", "7"],
                  ["Time to find one value", "unknown"],
                ].map(([k, v]) => (
                  <li
                    key={k}
                    className="flex items-baseline justify-between gap-4 py-3.5"
                  >
                    <span className="text-[0.8125rem] text-graphite">{k}</span>
                    <span className="text-[1rem] font-semibold tabular-nums">
                      {v}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="text-[0.75rem] leading-relaxed text-pencil">
                Most families are keeping several hundred of these.
              </p>
            </div>
          </Reveal>
        </div>
      </Frame>

      <section id="proof" className="relative border-b border-ink/10 bg-drape/40">
        <div aria-hidden className="stripe-field absolute inset-0 opacity-70" />
        <div className="relative mx-auto w-full max-w-6xl px-6 py-20">
          <Reveal>
            <div className="flex flex-col items-center gap-3 text-center">
              <Bracket className="text-graphite">The proof</Bracket>
              <h2 className="max-w-2xl text-[clamp(1.75rem,3.4vw,2.5rem)] leading-[1.05] font-bold tracking-[-0.02em] text-balance">
                Ask it something. Watch the row it read light up.
              </h2>
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="mt-12">
              <ProvenanceDemo />
            </div>
          </Reveal>
        </div>
      </section>

      <section className="relative border-b border-ink/10 bg-ink text-paper">
        <Lattice />
        <div className="relative mx-auto w-full max-w-6xl px-6 py-24">
          <Reveal>
            <div className="flex flex-col items-center gap-5 text-center">
              <Bracket className="text-paper/40">A record, not an opinion</Bracket>
              <h2 className="max-w-3xl text-[clamp(1.875rem,4vw,3rem)] leading-[1.03] font-bold tracking-[-0.025em] text-balance">
                Most health apps guess.
                <br />
                This one can show its working.
              </h2>
              <p className="max-w-xl text-[0.9375rem] leading-relaxed text-paper/55">
                A wrong number carried confidently is worse than the paper folder,
                because the folder never lies. So every value Parchi keeps has to
                point back at ink on a page.
              </p>
            </div>
          </Reveal>

          <div className="mt-20 grid gap-12 lg:grid-cols-2 lg:items-center">
            <Reveal delay={0.06}>
              <div className="flex flex-col gap-8">
                <h3 className="max-w-sm text-[clamp(1.5rem,2.6vw,2rem)] leading-[1.1] font-bold tracking-[-0.02em] text-balance">
                  Read from the page, never around it.
                </h3>
                <ul className="flex flex-col gap-6">
                  {claims.map((c) => (
                    <li key={c.title} className="flex gap-3">
                      <Marker className="mt-2 shrink-0" />
                      <div className="flex flex-col gap-1.5">
                        <p className="text-[0.9375rem] font-semibold">{c.title}</p>
                        <p className="max-w-md text-[0.8125rem] leading-relaxed text-paper/50">
                          {c.body}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>

            <Reveal delay={0.12}>
              <div className="flex flex-col gap-4">
                <Bracket className="text-paper/35">How a value survives</Bracket>
                <AnchorDiagram />
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <Frame className="border-b border-ink/10">
        <div className="grid gap-10 py-20 lg:grid-cols-[1fr_1.1fr]">
          <Reveal>
            <Bracket className="text-pencil">Permanent limits</Bracket>
            <h2 className="mt-5 max-w-sm text-[clamp(1.625rem,3vw,2.25rem)] leading-[1.06] font-bold tracking-[-0.02em] text-balance">
              It files and cites. It never interprets.
            </h2>
            <p className="mt-5 max-w-sm text-[0.875rem] leading-relaxed text-graphite">
              Explaining what a test measures is fine. Saying what a result means
              for a person is a clinical judgement, and it is not ours to make at
              any version.
            </p>
          </Reveal>

          <Reveal delay={0.08}>
            <ul className="divide-y divide-ink/10 border-y border-ink/10">
              {limits.map((l) => (
                <li
                  key={l}
                  className="flex items-center gap-3 py-4 text-[0.875rem] text-graphite"
                >
                  <span className="size-1 shrink-0 rounded-full bg-flag" />
                  Parchi will not {l}.
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </Frame>

      <Frame>
        <div className="flex flex-col items-center gap-6 py-24 text-center">
          <Reveal>
            <Bracket className="text-pencil">One page is enough</Bracket>
            <h2 className="mx-auto mt-5 max-w-2xl text-[clamp(1.875rem,4vw,3rem)] leading-[1.03] font-bold tracking-[-0.025em] text-balance">
              Start with the report on top of the pile.
            </h2>
            <p className="mx-auto mt-5 max-w-md text-[0.9375rem] leading-relaxed text-graphite">
              You do not have to hand over ten years today to find out whether
              this is worth your trust.
            </p>
            <Link
              href="/login?intent=start"
              className="mt-9 inline-flex items-center gap-2 rounded-sm bg-ink px-5 py-3 text-[0.9375rem] text-paper transition-opacity hover:opacity-90"
            >
              Open your record
              <HugeiconsIcon icon={ArrowRight01Icon} size={16} strokeWidth={2} />
            </Link>
          </Reveal>
        </div>
      </Frame>

      <footer className="border-t border-ink/10">
        <Frame>
          <div className="flex flex-wrap items-center justify-between gap-4 py-8 text-[0.75rem] text-pencil">
            <span>© 2026 Parchi. Being built in India.</span>
            <span>A filing tool, not a diagnostic device.</span>
          </div>
        </Frame>
      </footer>
    </main>
  );
}
