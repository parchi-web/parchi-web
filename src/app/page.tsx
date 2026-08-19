import Link from "next/link";
import type { Metadata } from "next";

import { MarkLockup } from "@/components/icons";
import { HandArrow, PaperField, Tick, Struck } from "@/components/art";
import Slip from "@/components/slip";
import { Reveal } from "@/components/reveal";

export const metadata: Metadata = {
  title: "Open your record",
  robots: { index: false, follow: false },
};

const steps = [
  {
    n: "01",
    title: "Photograph the folder",
    body: "Bulk upload or one page at a time. The original is kept untouched, forever.",
  },
  {
    n: "02",
    title: "Ask in plain words",
    body: "Every report, prescription and bill becomes searchable. English or Marathi.",
  },
  {
    n: "03",
    title: "Check the page",
    body: "Every value opens the patch of paper it was read from. Nothing is taken on trust.",
  },
];

const limits = [
  "diagnose anything",
  "tell you what a result means",
  "warn about interactions",
  "guess at handwriting",
  "train models on your records",
];

const ticker = [
  "which bills are still missing for the claim",
  "every report from dr. rao",
  "is the discharge summary in here",
  "show me the sugar readings since june",
  "what was her haemoglobin last winter",
];

export default function LandingPage() {
  return (
    <main className="min-h-dvh bg-drape text-ink">
      <nav className="sticky top-0 z-30 border-b border-ink/10 bg-drape/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
          <div className="flex items-baseline gap-2.5">
            <MarkLockup size={24} />
            <span className="text-[0.9375rem] font-bold tracking-tight uppercase">
              Parchi
            </span>
            <span className="font-mono text-[0.6875rem] text-pencil">
              /par-chee/
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Link
              href="/login"
              className="rounded-md px-3.5 py-2 text-[0.8125rem] transition-colors hover:bg-ink/[0.06]"
            >
              Sign in
            </Link>
            <Link
              href="/login?intent=start"
              className="rounded-md bg-ink px-4 py-2 text-[0.8125rem] text-paper transition-opacity hover:opacity-90"
            >
              Open your record
            </Link>
          </div>
        </div>
      </nav>

      <section className="graph relative overflow-hidden border-b border-ink/10">
        <PaperField />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 lg:grid-cols-[1.05fr_1fr] lg:py-24">
          <div>
            <Reveal>
              <p className="font-mono text-[0.6875rem] tracking-[0.14em] text-pencil uppercase">
                The app
              </p>
              <h1 className="mt-4 text-[clamp(2.25rem,5.4vw,3.5rem)] leading-[1.02] font-bold tracking-tight uppercase text-balance">
                Ten years of paper.
                <br />
                <span className="bg-marker px-2 pb-1">One search box.</span>
              </h1>
            </Reveal>

            <Reveal delay={0.08}>
              <p className="mt-6 max-w-lg text-[1.0625rem] leading-relaxed text-graphite">
                Upload the folder. Ask it anything. Every answer arrives with the
                page it was read from.
              </p>
            </Reveal>

            <Reveal delay={0.14}>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/login?intent=start"
                  className="rounded-md bg-ink px-5 py-3 text-[0.9375rem] text-paper transition-opacity hover:opacity-90"
                >
                  Open your record
                </Link>
                <Link
                  href="#how"
                  className="rounded-md border border-ink/15 bg-paper/70 px-5 py-3 text-[0.9375rem] transition-colors hover:bg-paper"
                >
                  See how it reads a page
                </Link>
              </div>
            </Reveal>

            <Reveal delay={0.2}>
              <p className="mt-8 max-w-md border-l-2 border-ink/20 pl-4 text-[0.8125rem] leading-relaxed text-graphite">
                <b className="font-semibold">parchi</b>{" "}
                <i className="text-pencil">noun</i> the slip you carry home from
                every hospital visit. Most families are keeping several hundred.
              </p>
            </Reveal>
          </div>

          <Reveal delay={0.1}>
            <div className="relative mx-auto flex max-w-md justify-center">
              <p className="absolute -top-8 right-0 max-w-[15rem] text-right text-[0.9375rem] text-graphite">
                &ldquo;What was her haemoglobin last winter?&rdquo;
              </p>
              <div className="art__slip">
                <Slip />
              </div>
              <div className="absolute -bottom-6 -right-2 rounded-sm border-2 border-ink bg-paper px-4 py-3 shadow-[9px_9px_0_var(--ink)]">
                <HandArrow />
                <p className="flex items-baseline gap-1.5 text-[2rem] leading-none font-bold tracking-tight">
                  9.2
                  <span className="text-[0.875rem] font-normal text-pencil">
                    g/dL
                  </span>
                  <span className="rounded-[2px] bg-flag px-1.5 py-0.5 font-mono text-[0.625rem] text-paper">
                    LOW
                  </span>
                </p>
                <p className="mt-1.5 font-mono text-[0.6875rem] leading-relaxed text-pencil">
                  ref 13.0 to 17.0 g/dL
                  <br />
                  was 10.1 in Nov
                </p>
                <p className="mt-2 flex items-center gap-1.5 font-mono text-[0.625rem] text-graphite">
                  <Tick />
                  PAGE 2 OF 4
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section id="how" className="border-b border-ink/10">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <div className="grid gap-px overflow-hidden rounded-lg border border-ink/12 bg-ink/10 sm:grid-cols-3">
            {steps.map(({ n, title, body }, i) => (
              <Reveal key={n} delay={i * 0.06}>
                <div className="flex h-full flex-col gap-3 bg-paper p-6">
                  <span className="font-mono text-[0.6875rem] tracking-[0.14em] text-pencil">
                    {n}
                  </span>
                  <h2 className="text-[1.0625rem] font-semibold tracking-tight">
                    {title}
                  </h2>
                  <p className="text-[0.8125rem] leading-relaxed text-graphite">
                    {body}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="border-b border-ink/10">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 lg:grid-cols-[1fr_1.1fr]">
          <Reveal>
            <p className="font-mono text-[0.6875rem] tracking-[0.14em] text-pencil uppercase">
              Not a device
            </p>
            <h2 className="mt-4 text-[clamp(1.5rem,3vw,2rem)] leading-tight font-bold tracking-tight uppercase text-balance">
              It files and cites.
              <br />
              It never interprets.
            </h2>
            <p className="mt-4 max-w-sm text-[0.875rem] leading-relaxed text-graphite">
              Explaining what a test measures is fine. Saying what a result means
              for a person is not, and never will be.
            </p>
          </Reveal>

          <Reveal delay={0.08}>
            <ul className="divide-y divide-ink/10 overflow-hidden rounded-lg border border-ink/12 bg-paper">
              {limits.map((l) => (
                <li
                  key={l}
                  className="flex items-center gap-3 px-5 py-3.5 text-[0.875rem] text-graphite"
                >
                  <Struck />
                  <span>Parchi will not {l}.</span>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      <div className="overflow-hidden border-b border-ink/10 bg-paper py-3">
        <div className="flex w-max animate-[ticker_38s_linear_infinite] gap-10 font-mono text-[0.75rem] text-pencil">
          {[...ticker, ...ticker, ...ticker].map((q, i) => (
            <span key={i} className="flex shrink-0 items-center gap-10">
              &ldquo;{q}&rdquo;
              <span className="size-1 rotate-45 bg-marker" />
            </span>
          ))}
        </div>
      </div>

      <footer>
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-[0.75rem] text-pencil">
          <span>© 2026 Parchi. Being built in India.</span>
          <span>A filing tool, not a diagnostic device.</span>
        </div>
      </footer>
    </main>
  );
}
