import Link from "next/link";

import { Doodle } from "@/components/doodle";
import { cn } from "@/lib/utils";

const RX = [
  { line: "Photograph every report, prescription and bill", dose: "1-0-0", when: "as it comes" },
  { line: "Ask the folder in plain words", dose: "SOS", when: "whenever you need" },
  { line: "Print one page for the doctor", dose: "0-0-1", when: "before each visit" },
];

const CBC = [
  { test: "RBC count", result: "4.1", range: "4.5 - 5.5" },
  { test: "Haemoglobin", result: "9.2", range: "13.0 - 17.0", lit: true },
  { test: "Platelets", result: "2.41", range: "1.5 - 4.1" },
];

const ADVICE = [
  "Will not diagnose anything.",
  "Will not say what a result means for you.",
  "Will not warn about drug interactions.",
  "Will not train models on your records.",
];

function Field({
  label,
  value,
  className,
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div className={cn("flex items-baseline gap-2", className)}>
      <span className="shrink-0 text-[0.6875rem] tracking-[0.12em] text-pencil uppercase">
        {label}
      </span>
      <span className="min-w-0 flex-1 truncate border-b border-dotted border-ink/40 pb-0.5 text-[0.9375rem]">
        {value}
      </span>
    </div>
  );
}

function Stamp({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "pointer-events-none absolute inline-flex flex-col items-center border-[3px] border-double border-ink/55 px-3 py-1 text-center text-[0.75rem] leading-tight font-bold tracking-[0.2em] text-ink/55 uppercase mix-blend-multiply select-none",
        className,
      )}
    >
      {children}
    </span>
  );
}

function Staple() {
  return (
    <svg aria-hidden viewBox="0 0 60 16" className="absolute -top-2 left-10 z-10 h-4 w-14 -rotate-6">
      <path
        d="M4 12 L4 5 Q4 3 6 3 L54 3 Q56 3 56 5 L56 12"
        fill="none"
        className="stroke-graphite"
        strokeWidth={2.4}
        strokeLinecap="round"
      />
    </svg>
  );
}

function Signature() {
  return (
    <svg aria-hidden viewBox="0 0 220 60" className="h-12 w-44 overflow-visible">
      <path
        d="M6 44 C 18 10, 30 10, 30 34 C 30 48, 22 50, 26 36 C 32 18, 46 14, 50 30 C 53 42, 60 44, 66 28 C 70 18, 78 20, 80 32 C 82 44, 92 40, 98 26 C 104 14, 114 22, 112 34 C 110 46, 124 40, 134 30 C 146 20, 168 34, 210 22"
        fill="none"
        className="stroke-ink"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-2 border-t border-ink/15 py-5 sm:grid-cols-[7.5rem_1fr] sm:gap-6">
      <span className="pt-0.5 text-[0.6875rem] tracking-[0.14em] text-pencil uppercase">
        {label}
      </span>
      <div>{children}</div>
    </div>
  );
}

export function OpdSlip() {
  return (
    <div className="relative mx-auto w-full max-w-[46rem]">
      <div
        aria-hidden
        className="absolute inset-0 translate-x-3 translate-y-4 rotate-[1.4deg] bg-paper/70 [filter:var(--paper-drop)]"
      />

      <article className="relative -rotate-[0.35deg] bg-paper [filter:var(--paper-drop)]">
        <Staple />

        <div className="flex items-center justify-between border-b-2 border-dashed border-ink/25 px-6 py-3 sm:px-10">
          <span className="text-[0.6875rem] tracking-[0.14em] text-pencil uppercase">
            Keep this half
          </span>
          <span className="text-[0.75rem] tabular-nums">Regn. No. 0417</span>
        </div>

        <div className="relative px-6 pt-8 pb-10 sm:px-10">
          <header className="flex flex-col items-center gap-1 border-b-4 border-double border-ink pb-4 text-center">
            <span className="text-[clamp(2rem,6vw,3rem)] leading-none font-bold tracking-[0.32em]">
              PARCHI
            </span>
            <span className="text-[0.6875rem] tracking-[0.2em] text-graphite uppercase">
              Family records | out-patient slip
            </span>
          </header>

          <p className="py-8 text-center text-[clamp(1.625rem,4.4vw,2.625rem)] leading-[1.12] font-medium tracking-[-0.025em]">
            The folder you already carry, finally <Doodle double>answerable</Doodle>.
          </p>

          <div className="relative grid gap-x-8 gap-y-4 pb-6 sm:grid-cols-2">
            <Field label="Name" value="Asha Kulkarni" className="sm:col-span-2" />
            <Field label="Age / Sex" value="64 / F" />
            <Field label="Date" value="14.03.2026" />
            <Field label="Ref. by" value="Dr. Meera Iyer" className="sm:col-span-2" />
            <Stamp className="-top-3 right-0 rotate-[-11deg] sm:right-4">
              Filed
              <span className="text-[0.5625rem] tracking-[0.14em]">14 Mar 2026</span>
            </Stamp>
          </div>

          <Section label="C/O">
            <p className="text-[1rem] leading-relaxed">
              A plastic folder of 26 reports from 4 labs over 7 years. Cannot find last
              March&apos;s haemoglobin when the doctor asks for it.
            </p>
          </Section>

          <Section label="Rx">
            <div className="flex gap-4">
              <span aria-hidden className="text-[2.25rem] leading-none font-medium">
                ℞
              </span>
              <ol className="flex flex-1 flex-col">
                {RX.map((r, i) => (
                  <li
                    key={r.line}
                    className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 border-b border-ink/10 py-2.5 last:border-b-0"
                  >
                    <span className="text-[0.75rem] text-pencil tabular-nums">{i + 1}.</span>
                    <span className="min-w-0 flex-1 text-[0.9375rem]">{r.line}</span>
                    <span className="text-[0.875rem] font-medium tabular-nums">{r.dose}</span>
                    <span className="w-full pl-5 text-[0.75rem] text-pencil sm:w-auto sm:pl-0">
                      {r.when}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </Section>

          <Section label="Investigations">
            <div className="relative">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-ink text-[0.625rem] tracking-[0.14em] text-pencil uppercase">
                    <th className="pb-1.5 font-normal">Test</th>
                    <th className="pb-1.5 font-normal">Result</th>
                    <th className="pb-1.5 text-right font-normal">Printed range</th>
                  </tr>
                </thead>
                <tbody>
                  {CBC.map((r) => (
                    <tr key={r.test} className="border-b border-ink/10">
                      <td className="py-2 text-[0.875rem]">
                        <span className={r.lit ? "bg-marker px-1" : ""}>{r.test}</span>
                      </td>
                      <td className="py-2 text-[0.875rem] font-medium tabular-nums">{r.result}</td>
                      <td className="py-2 text-right text-[0.8125rem] text-pencil tabular-nums">
                        {r.range}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-3 text-[0.8125rem] text-graphite">
                Asked &ldquo;what was her haemoglobin in March&rdquo;. Answer: 9.2, from file
                01, page 1, row 2. Every answer names the line it was read from.
              </p>
            </div>
          </Section>

          <Section label="Diagnosis">
            <div className="relative">
              <p className="text-[1rem]">
                Not ours to make. <span className="text-pencil">That is your doctor&apos;s job.</span>
              </p>
              <Stamp className="-top-1 right-0 hidden rotate-[6deg] md:inline-flex">
                Read from the ink
              </Stamp>
            </div>
          </Section>

          <Section label="Advice">
            <ul className="flex flex-col gap-1.5">
              {ADVICE.map((a) => (
                <li key={a} className="text-[0.9375rem]">
                  {a}
                </li>
              ))}
            </ul>
          </Section>

          <div className="mt-4 flex flex-col gap-8 border-t-4 border-double border-ink pt-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-col gap-1 text-[0.75rem] text-pencil">
              <span>Valid for life. Free while we are building.</span>
              <span>Already registered? <Link href="/login" className="text-ink underline underline-offset-4">Sign in</Link></span>
            </div>
            <div className="flex flex-col items-start gap-1 sm:items-end">
              <Signature />
              <span className="w-full border-t border-ink/50 pt-1 text-[0.625rem] tracking-[0.14em] text-pencil uppercase sm:text-right">
                Signature of the record keeper
              </span>
              <Link
                href="/login?intent=start"
                className="mt-3 bg-ink px-5 py-3 text-[0.9375rem] text-paper transition-opacity hover:opacity-90"
              >
                Sign and open your record
              </Link>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}
