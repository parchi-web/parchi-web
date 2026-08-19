"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ShieldKeyIcon, Alert02Icon, PenTool01Icon } from "@hugeicons/core-free-icons";

import { cn } from "@/lib/utils";

type Extracted = {
  id: string;
  analyte: string;
  value: string;
  unit: string;
  range: string;
  page: number;
  row: number;
  tokens: number;
  confidence: number;
};

const PENDING: Extracted[] = [];

export function SplitViewer({ status }: { status: string }) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const values = PENDING;
  const active = values.find((v) => v.id === activeId) ?? null;

  return (
    <div className="grid min-h-0 flex-1 lg:grid-cols-[1.25fr_1fr]">
      <section className="flex min-h-0 flex-col border-b lg:border-r lg:border-b-0">
        <div className="flex shrink-0 items-center justify-between border-b px-5 py-3">
          <span className="text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
            Original
          </span>
          <span className="text-[0.6875rem] text-muted-foreground">
            never altered
          </span>
        </div>

        <div className="flex flex-1 items-center justify-center p-6">
          <div className="flex w-full max-w-md flex-col items-center gap-4 rounded-md border border-dashed px-6 py-16 text-center">
            <HugeiconsIcon
              icon={ShieldKeyIcon}
              size={28}
              strokeWidth={1.3}
              className="text-muted-foreground"
            />
            <p className="text-[0.875rem] font-medium">
              The page will render here
            </p>
            <p className="max-w-xs text-[0.75rem] leading-relaxed text-muted-foreground">
              Clicking a value on the right highlights the exact region it was
              read from. Nothing is displayed until the extraction engine clears
              its accuracy gate.
            </p>
          </div>
        </div>
      </section>

      <section className="flex min-h-0 flex-col">
        <div className="flex shrink-0 items-center justify-between border-b px-5 py-3">
          <span className="text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
            Extracted
          </span>
          <span
            className={cn(
              "rounded-sm px-2 py-0.5 text-[0.6875rem]",
              status === "filed"
                ? "bg-marker text-ink"
                : "bg-secondary text-muted-foreground",
            )}
          >
            {status}
          </span>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-5">
          {values.length === 0 ? (
            <>
              <div className="flex gap-3 rounded-md border bg-muted/40 px-4 py-3.5">
                <HugeiconsIcon
                  icon={Alert02Icon}
                  size={18}
                  strokeWidth={1.5}
                  className="mt-0.5 shrink-0 text-muted-foreground"
                />
                <p className="text-[0.75rem] leading-relaxed text-muted-foreground">
                  No values yet. Parchi stores and classifies the document, then
                  extracts only once every reading can be anchored to a region of
                  the page.
                </p>
              </div>

              <div className="flex flex-col gap-3">
                <span className="text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
                  What will appear here
                </span>
                <ol className="flex flex-col gap-2.5">
                  {[
                    "The analyte exactly as printed, in its own script.",
                    "The value, and the reference range from this report only.",
                    "The page and row it was read from.",
                    "How many detected tokens the characters matched.",
                  ].map((s, i) => (
                    <li key={s} className="flex gap-3">
                      <span className="mt-px text-[0.6875rem] tabular-nums text-muted-foreground">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="text-[0.75rem] leading-relaxed text-muted-foreground">
                        {s}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            </>
          ) : (
            values.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setActiveId(v.id === activeId ? null : v.id)}
                className={cn(
                  "flex flex-col gap-2 rounded-md border p-4 text-left transition-colors",
                  active?.id === v.id
                    ? "border-ink bg-secondary"
                    : "hover:bg-secondary/50",
                )}
              >
                <span className="text-[0.75rem] text-muted-foreground">
                  {v.analyte}
                </span>
                <span className="flex items-baseline gap-2">
                  <motion.span
                    layout
                    className="text-[1.5rem] leading-none font-medium tabular-nums"
                  >
                    {v.value}
                  </motion.span>
                  <span className="text-[0.8125rem] text-muted-foreground">
                    {v.unit}
                  </span>
                </span>
                <span className="text-[0.6875rem] text-muted-foreground">
                  page {v.page}, row {v.row} · {v.tokens} tokens matched
                </span>
              </button>
            ))
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2 border-t px-5 py-3.5">
          <HugeiconsIcon
            icon={PenTool01Icon}
            size={15}
            strokeWidth={1.6}
            className="text-muted-foreground"
          />
          <p className="text-[0.6875rem] text-muted-foreground">
            Corrections append. They never overwrite the original reading.
          </p>
        </div>
      </section>
    </div>
  );
}
