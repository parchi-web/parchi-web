"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon, Cancel01Icon } from "@hugeicons/core-free-icons";

type Row = { id: string; label: string; value: string; unit: string; ref: string };

const ROWS: Row[] = [
  { id: "hb", label: "Haemoglobin", value: "9.2", unit: "g/dL", ref: "13.0 - 17.0" },
  { id: "rbc", label: "RBC count", value: "4.1", unit: "mil/µL", ref: "4.5 - 5.5" },
  { id: "wbc", label: "WBC count", value: "7,200", unit: "/µL", ref: "4,000 - 11,000" },
  { id: "plt", label: "Platelets", value: "2.41", unit: "lakh/µL", ref: "1.5 - 4.1" },
  { id: "mcv", label: "MCV", value: "78.4", unit: "fL", ref: "83 - 101" },
];

type Question = { q: string; rowId: string; answer: string; note: string };

const QUESTIONS: Question[] = [
  {
    q: "what was her haemoglobin",
    rowId: "hb",
    answer: "9.2 g/dL",
    note: "Below the range printed on this report, which is 13.0 to 17.0 g/dL.",
  },
  {
    q: "were the platelets normal",
    rowId: "plt",
    answer: "2.41 lakh/µL",
    note: "Inside the range printed on this report, which is 1.5 to 4.1 lakh/µL.",
  },
  {
    q: "what was her vitamin d",
    rowId: "",
    answer: "Not in this record",
    note: "No vitamin D result appears on any filed report. Parchi will not estimate one.",
  },
];

export function ProvenanceDemo() {
  const [asked, setAsked] = useState<Question | null>(null);
  const activeRow = asked?.rowId ?? "";

  return (
    <div className="grid overflow-hidden rounded-lg border border-paper/12 lg:grid-cols-[1fr_1fr]">
      <div className="relative border-b border-paper/10 bg-paper p-6 text-ink lg:border-r lg:border-b-0">
        <div className="flex items-baseline justify-between">
          <span className="text-[0.6875rem] font-semibold tracking-[0.12em] uppercase">
            Sunrise Pathology
          </span>
          <span className="text-[0.6875rem] text-pencil">14 MAR 2026</span>
        </div>
        <div className="mt-1 h-px bg-ink/25" />

        <div className="mt-4 flex flex-col">
          {ROWS.map((r) => {
            const on = activeRow === r.id;
            return (
              <div key={r.id} className="relative">
                {on && (
                  <motion.div
                    layoutId="anchor"
                    className="absolute inset-0 rounded-[3px] bg-marker"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                <div
                  className={`relative flex items-center justify-between px-2 py-2 text-[0.8125rem] transition-colors ${
                    on ? "text-ink" : "text-ink/45"
                  }`}
                >
                  <span>{r.label}</span>
                  <span className="flex items-baseline gap-3 tabular-nums">
                    <span className={on ? "font-semibold" : ""}>{r.value}</span>
                    <span className="w-24 text-right text-[0.6875rem] text-pencil">
                      {r.ref}
                    </span>
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <p className="mt-5 text-[0.625rem] tracking-[0.12em] text-pencil uppercase">
          Electronically generated · page 2 of 4
        </p>

        <AnimatePresence>
          {asked && asked.rowId && (
            <motion.p
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              className="mt-4 text-[0.6875rem] text-pencil"
            >
              Highlighted because the answer was read from this row.
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      <div className="flex flex-col gap-5 bg-ink p-6">
        <p className="text-[0.6875rem] tracking-[0.14em] text-paper/40 uppercase">
          Try it
        </p>

        <div className="flex flex-wrap gap-2">
          {QUESTIONS.map((item) => {
            const on = asked?.q === item.q;
            return (
              <button
                key={item.q}
                type="button"
                onClick={() => setAsked(on ? null : item)}
                className={`rounded-full border px-3.5 py-2 text-left text-[0.8125rem] transition-colors ${
                  on
                    ? "border-marker bg-marker text-ink"
                    : "border-paper/20 text-paper/65 hover:border-paper/40 hover:text-paper"
                }`}
              >
                {item.q}
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          {asked ? (
            <motion.div
              key={asked.q}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              className="flex flex-col gap-4 rounded-md border border-paper/12 bg-paper/[0.04] p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-[1.75rem] leading-none font-bold tracking-tight text-paper">
                  {asked.answer}
                </p>
                <button
                  type="button"
                  onClick={() => setAsked(null)}
                  aria-label="Clear"
                  className="text-paper/35 transition-colors hover:text-paper"
                >
                  <HugeiconsIcon icon={Cancel01Icon} size={16} strokeWidth={1.8} />
                </button>
              </div>

              <p className="text-[0.8125rem] leading-relaxed text-paper/55">
                {asked.note}
              </p>

              {asked.rowId ? (
                <span className="inline-flex w-fit items-center gap-2 rounded-full bg-marker/15 px-3 py-1.5 text-[0.75rem] text-marker">
                  <span className="size-1.5 rounded-full bg-marker" />
                  CBC report · 14 Mar 2026 · page 2
                </span>
              ) : (
                <span className="inline-flex w-fit items-center gap-2 rounded-full bg-paper/[0.07] px-3 py-1.5 text-[0.75rem] text-paper/50">
                  No source, so no answer
                </span>
              )}
            </motion.div>
          ) : (
            <motion.p
              key="idle"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-2 rounded-md border border-dashed border-paper/15 px-5 py-8 text-[0.8125rem] text-paper/40"
            >
              Pick a question. The row it was read from lights up on the left.
              <HugeiconsIcon icon={ArrowRight01Icon} size={15} strokeWidth={1.7} />
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
