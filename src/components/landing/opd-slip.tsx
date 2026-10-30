import Link from "next/link";

import { DrawnDoodle, DrawnSignature, Investigations, StampIn } from "@/components/landing/slip-live";
import { cn } from "@/lib/utils";

const GRAIN =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='g'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.086 0 0 0 0 0.075 0 0 0 0 0.122 0 0 0 0.035 0'/></filter><rect width='100%' height='100%' filter='url(%23g)'/></svg>\")";

function PunchHoles() {
  return (
    <>
      {["top-[22%]", "top-[72%]"].map((at) => (
        <span
          key={at}
          aria-hidden
          className={`absolute left-3 z-10 size-3.5 rounded-full bg-drape shadow-[inset_0_1.5px_2px_rgba(22,19,31,0.35)] sm:left-4 ${at}`}
        />
      ))}
    </>
  );
}

const RX = [
  { line: "Photograph every report, prescription and bill", dose: "1-0-0", when: "as it comes" },
  { line: "Ask the folder in plain words", dose: "SOS", when: "whenever you need" },
  { line: "Print one page for the doctor", dose: "0-0-1", when: "before each visit" },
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
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 mix-blend-multiply"
          style={{ backgroundImage: GRAIN }}
        />
        <PunchHoles />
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
            The folder you already carry, finally <DrawnDoodle>answerable</DrawnDoodle>.
          </p>

          <div className="relative grid gap-x-8 gap-y-4 pb-6 sm:grid-cols-2">
            <Field label="Name" value="Asha Kulkarni" className="sm:col-span-2" />
            <Field label="Age / Sex" value="64 / F" />
            <Field label="Date" value="14.03.2026" />
            <Field label="Ref. by" value="Dr. Meera Iyer" className="sm:col-span-2" />
            <StampIn rotate={-11} delay={0.4} className="-top-3 right-0 sm:right-4">
              Filed
              <span className="text-[0.5625rem] tracking-[0.14em]">14 Mar 2026</span>
            </StampIn>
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
            <Investigations />
          </Section>

          <Section label="Diagnosis">
            <div className="relative">
              <p className="text-[1rem]">
                Not ours to make. <span className="text-pencil">That is your doctor&apos;s job.</span>
              </p>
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

          <div className="relative mt-4 flex flex-col gap-8 border-t-4 border-double border-ink pt-6 sm:flex-row sm:items-end sm:justify-between">
            <StampIn rotate={-6} delay={0.2} className="top-6 left-[38%] hidden sm:inline-flex">
              Read from the ink
            </StampIn>
            <div className="flex flex-col gap-1 text-[0.75rem] text-pencil">
              <span>Valid for life. Free while we are building.</span>
              <span>Already registered? <Link href="/login" className="text-ink underline underline-offset-4">Sign in</Link></span>
            </div>
            <div className="flex flex-col items-start gap-1 sm:items-end">
              <DrawnSignature />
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
