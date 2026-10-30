"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";

import { cn } from "@/lib/utils";

const EASE = [0.16, 1, 0.3, 1] as const;

const ROWS = [
  { test: "RBC count", result: "4.1", range: "4.5 - 5.5" },
  { test: "Haemoglobin", result: "9.2", range: "13.0 - 17.0" },
  { test: "Platelets", result: "2.41", range: "1.5 - 4.1" },
];

const QUESTIONS = [
  {
    ask: "her haemoglobin in March",
    row: 1,
    answer: "9.2, read from file 01, page 1, row 2.",
  },
  {
    ask: "platelets in the same report",
    row: 2,
    answer: "2.41, read from file 01, page 1, row 3.",
  },
  {
    ask: "a vitamin D test",
    row: null,
    answer: "Not in this folder. No vitamin D test has been filed, so nothing is guessed.",
  },
];

function Tick({ on }: { on: boolean }) {
  const still = useReducedMotion();
  return (
    <span className="relative inline-flex size-4 shrink-0 items-center justify-center border border-ink/70">
      <svg viewBox="0 0 20 20" className="absolute -top-1.5 -right-1 size-6 overflow-visible">
        <motion.path
          d="M3 11 L8 16 L19 2"
          fill="none"
          className="stroke-ink"
          strokeWidth={2.4}
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={false}
          animate={{ pathLength: on ? 1 : 0, opacity: on ? 1 : 0 }}
          transition={{ duration: still ? 0 : 0.35, ease: EASE }}
        />
      </svg>
    </span>
  );
}

export function Investigations() {
  const [picked, setPicked] = useState(0);
  const still = useReducedMotion();
  const question = QUESTIONS[picked] ?? QUESTIONS[0]!;

  return (
    <div className="flex flex-col gap-5">
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-[0.8125rem] text-graphite">Ask the folder. Tick one.</legend>
        {QUESTIONS.map((q, i) => (
          <label key={q.ask} className="flex cursor-pointer items-center gap-3 text-[0.9375rem]">
            <input
              type="radio"
              name="ask"
              className="sr-only"
              checked={picked === i}
              onChange={() => setPicked(i)}
            />
            <Tick on={picked === i} />
            <span className={cn("transition-colors", picked === i ? "text-ink" : "text-graphite")}>
              {q.ask}
            </span>
          </label>
        ))}
      </fieldset>

      <table className="w-full text-left">
        <thead>
          <tr className="border-b border-ink text-[0.625rem] tracking-[0.14em] text-pencil uppercase">
            <th className="pb-1.5 font-normal">Test</th>
            <th className="pb-1.5 font-normal">Result</th>
            <th className="pb-1.5 text-right font-normal">Printed range</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map((r, i) => {
            const lit = question.row === i;
            return (
              <tr key={r.test} className="border-b border-ink/10">
                <td className="py-2 text-[0.875rem]">
                  <span className="relative inline-block px-1">
                    <motion.span
                      aria-hidden
                      className="absolute inset-0 origin-left bg-marker"
                      initial={false}
                      animate={{ scaleX: lit ? 1 : 0 }}
                      transition={{ duration: still ? 0 : 0.45, ease: EASE }}
                    />
                    <span className="relative">{r.test}</span>
                  </span>
                </td>
                <td className="py-2 text-[0.875rem] font-medium tabular-nums">{r.result}</td>
                <td className="py-2 text-right text-[0.8125rem] text-pencil tabular-nums">
                  {r.range}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <motion.p
        key={picked}
        initial={still ? false : { opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: EASE }}
        aria-live="polite"
        className="border-l-2 border-ink pl-3 text-[0.9375rem]"
      >
        <span className="text-pencil">Answer: </span>
        {question.answer}
      </motion.p>
    </div>
  );
}

const INK =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120'><filter id='i'><feTurbulence type='fractalNoise' baseFrequency='0.55' numOctaves='3' seed='7'/><feColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 2.2 -0.15'/></filter><rect width='100%' height='100%' filter='url(%23i)'/></svg>\")";

export function StampIn({
  children,
  className,
  rotate,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  rotate: number;
  delay?: number;
}) {
  const still = useReducedMotion();
  return (
    <motion.span
      aria-hidden
      initial={still ? false : { opacity: 0, scale: 1.35, rotate: rotate - 6 }}
      whileInView={{ opacity: 1, scale: 1, rotate }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.28, delay, ease: EASE }}
      style={{ rotate, maskImage: INK, WebkitMaskImage: INK }}
      className={cn(
        "pointer-events-none absolute inline-flex flex-col items-center border-[3px] border-double border-ink/55 px-3 py-1 text-center text-[0.75rem] leading-tight font-bold tracking-[0.2em] text-ink/55 uppercase mix-blend-multiply select-none",
        className,
      )}
    >
      {children}
    </motion.span>
  );
}

export function DrawnSignature() {
  const still = useReducedMotion();
  return (
    <svg aria-hidden viewBox="0 0 220 60" className="h-12 w-44 overflow-visible">
      <motion.path
        d="M6 44 C 18 10, 30 10, 30 34 C 30 48, 22 50, 26 36 C 32 18, 46 14, 50 30 C 53 42, 60 44, 66 28 C 70 18, 78 20, 80 32 C 82 44, 92 40, 98 26 C 104 14, 114 22, 112 34 C 110 46, 124 40, 134 30 C 146 20, 168 34, 210 22"
        fill="none"
        className="stroke-ink"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={still ? false : { pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true, margin: "-40px" }}
        transition={{ duration: 1.4, ease: [0.45, 0, 0.25, 1] }}
      />
    </svg>
  );
}

export function DrawnDoodle({ children }: { children: React.ReactNode }) {
  const still = useReducedMotion();
  const paths = [
    { d: "M4 24 C 48 14, 92 30, 138 20 S 226 12, 296 18", w: 9, delay: 0.25 },
    { d: "M22 33 C 80 25, 140 36, 200 28 S 262 26, 284 30", w: 6, delay: 0.6 },
  ];
  return (
    <span className="relative inline-block whitespace-nowrap">
      <span className="relative">{children}</span>
      <svg
        aria-hidden
        viewBox="0 0 300 40"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-[-0.06em] -bottom-[0.18em] h-[0.3em] w-[calc(100%+0.12em)] overflow-visible"
      >
        {paths.map((p) => (
          <motion.path
            key={p.d}
            d={p.d}
            fill="none"
            className="stroke-marker"
            strokeWidth={p.w}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            initial={still ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.55, delay: p.delay, ease: [0.45, 0, 0.25, 1] }}
          />
        ))}
      </svg>
    </span>
  );
}
