import Link from "next/link";

import { Doodle } from "@/components/doodle";

const FILED = [
  { kind: "Complete blood count", from: "Sunrise Pathology", on: "14 Mar 2026", lit: true },
  { kind: "Prescription", from: "Dr. Meera Iyer", on: "02 Mar 2026" },
  { kind: "Pharmacy bill", from: "Apollo Pharmacy", on: "02 Mar 2026" },
  { kind: "Thyroid profile", from: "Metropolis", on: "18 Jan 2026" },
  { kind: "Discharge summary", from: "Ruby Hall Clinic", on: "09 Nov 2025" },
];

function FileCover() {
  return (
    <div className="relative w-full max-w-[30rem] -rotate-[1.2deg] [filter:var(--paper-drop)]">
      <div className="bg-paper px-6 pt-6 pb-7 sm:px-8">
        <div className="flex items-baseline justify-between border-b-2 border-ink pb-2">
          <span className="text-[0.6875rem] tracking-[0.18em] uppercase">Case file</span>
          <span className="text-[0.6875rem] tabular-nums">No. 0417</span>
        </div>
        <div className="flex items-baseline justify-between gap-4 border-b border-ink/15 py-3">
          <span className="text-[1.125rem] font-medium">Asha Kulkarni</span>
          <span className="text-[0.75rem] text-pencil">mother | 64</span>
        </div>

        <div className="flex items-baseline justify-between pt-4 pb-1">
          <span className="text-[0.625rem] tracking-[0.16em] text-pencil uppercase">Index</span>
          <span className="text-[0.625rem] tracking-[0.16em] text-pencil uppercase">filed</span>
        </div>
        <ol className="flex flex-col">
          {FILED.map((row, i) => (
            <li key={row.kind} className="flex items-baseline gap-2 border-b border-ink/10 py-2.5">
              <span className="w-5 shrink-0 text-[0.6875rem] text-pencil tabular-nums">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="flex min-w-0 flex-col">
                <span
                  className={
                    row.lit
                      ? "self-start bg-marker px-1 text-[0.875rem] font-medium"
                      : "text-[0.875rem]"
                  }
                >
                  {row.kind}
                </span>
                <span className="truncate text-[0.6875rem] text-pencil">{row.from}</span>
              </span>
              <span aria-hidden className="mb-1 min-w-4 flex-1 self-end border-b border-dotted border-ink/30" />
              <span className="shrink-0 text-[0.75rem] text-graphite tabular-nums">{row.on}</span>
            </li>
          ))}
        </ol>

        <div className="mt-5 flex flex-col gap-1.5 border-l-2 border-ink pl-3">
          <span className="text-[0.75rem] text-pencil">asked | what was her haemoglobin in march</span>
          <span className="text-[0.9375rem]">
            <b className="font-medium tabular-nums">9.2 g/dL</b>{" "}
            <span className="text-pencil">from file 01, page 1, row 3</span>
          </span>
        </div>
      </div>
    </div>
  );
}

export function Hero() {
  return (
    <section className="dotted-field relative overflow-hidden border-b border-ink/10 bg-drape">
      <div className="mx-auto grid w-full max-w-6xl items-center gap-14 px-6 pt-16 pb-20 sm:pt-20 lg:grid-cols-[1.1fr_1fr] lg:gap-10 lg:pt-24 lg:pb-28">
        <div className="flex flex-col gap-8">
          <span className="text-[0.75rem] tracking-[0.16em] text-graphite uppercase">
            For the family that keeps the folder
          </span>
          <h1 className="text-[clamp(2.5rem,6vw,4.5rem)] leading-[1.02] font-medium tracking-[-0.035em]">
            The folder you already carry, finally{" "}
            <Doodle double>answerable</Doodle>.
          </h1>
          <p className="max-w-md text-[1rem] leading-relaxed text-graphite">
            Photograph every report, prescription and bill. Parchi files each one, and
            every answer points to the line on the page it came from.
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link
              href="/login?intent=start"
              className="bg-ink px-5 py-3 text-[0.9375rem] text-paper transition-opacity hover:opacity-90"
            >
              Open your record
            </Link>
            <Link
              href="/login"
              className="text-[0.875rem] text-graphite underline underline-offset-4 transition-colors hover:text-ink"
            >
              I already have one
            </Link>
          </div>
        </div>

        <div className="flex justify-center lg:justify-end">
          <FileCover />
        </div>
      </div>
    </section>
  );
}
