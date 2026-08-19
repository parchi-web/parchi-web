import { HugeiconsIcon } from "@hugeicons/react";
import { ShieldKeyIcon } from "@hugeicons/core-free-icons";

const rows = [
  { label: "Haemoglobin", value: "9.2", ref: "13.0 - 17.0", flagged: true },
  { label: "RBC count", value: "4.1", ref: "4.5 - 5.5" },
  { label: "Platelets", value: "2.41", ref: "1.5 - 4.1" },
  { label: "WBC count", value: "7,200", ref: "4,000 - 11,000" },
];

export function ViewerPreview() {
  return (
    <div className="grid overflow-hidden rounded-lg border border-paper/12 bg-paper/[0.04] backdrop-blur-sm md:grid-cols-[1.1fr_1fr]">
      <div className="relative border-b border-paper/10 p-6 md:border-r md:border-b-0">
        <div className="flex items-baseline justify-between">
          <span className="text-[0.6875rem] tracking-[0.12em] text-paper/45 uppercase">
            Sunrise Pathology
          </span>
          <span className="text-[0.6875rem] text-paper/35">14 MAR 2026</span>
        </div>

        <div className="mt-5 flex flex-col gap-2.5">
          {rows.map((r) => (
            <div
              key={r.label}
              className={
                r.flagged
                  ? "flex items-center justify-between rounded-[3px] bg-marker px-2.5 py-1.5 text-ink"
                  : "flex items-center justify-between px-2.5 py-1.5 text-paper/35"
              }
            >
              <span className="text-[0.8125rem]">{r.label}</span>
              <span
                className={
                  r.flagged
                    ? "text-[0.8125rem] font-semibold text-flag"
                    : "text-[0.8125rem]"
                }
              >
                {r.value}
              </span>
            </div>
          ))}
        </div>

        <p className="mt-6 text-[0.625rem] tracking-[0.12em] text-paper/25 uppercase">
          Electronically generated · page 2 of 4
        </p>
      </div>

      <div className="flex flex-col gap-5 p-6">
        <div className="flex items-center gap-2 text-[0.6875rem] tracking-[0.12em] text-paper/45 uppercase">
          <HugeiconsIcon icon={ShieldKeyIcon} size={14} strokeWidth={1.6} />
          Read from the page
        </div>

        <div>
          <p className="flex items-baseline gap-2">
            <span className="text-[2.75rem] leading-none font-bold tracking-tight text-paper">
              9.2
            </span>
            <span className="text-[0.9375rem] text-paper/45">g/dL</span>
          </p>
          <p className="mt-2 text-[0.8125rem] text-paper/55">
            Reference range printed on this report: 13.0 to 17.0 g/dL
          </p>
        </div>

        <div className="flex flex-col gap-2 border-t border-paper/10 pt-4">
          {[
            ["Analyte", "Haemoglobin"],
            ["Source", "Page 2, row 3"],
            ["Anchored", "Matched to 4 detected tokens"],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 text-[0.75rem]">
              <span className="text-paper/35">{k}</span>
              <span className="text-right text-paper/70">{v}</span>
            </div>
          ))}
        </div>

        <p className="text-[0.6875rem] leading-relaxed text-paper/30">
          Parchi records what the page says. It does not tell you what it means.
        </p>
      </div>
    </div>
  );
}
