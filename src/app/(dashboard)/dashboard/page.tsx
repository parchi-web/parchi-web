"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import {
  Add01Icon,
  ArrowUp01Icon,
  File01Icon,
  ChartLineData01Icon,
  Search01Icon,
  ShieldKeyIcon,
} from "@hugeicons/core-free-icons";

import { Mark } from "@/components/icons";
import { useSheet } from "@/components/sheets/use-sheet";
import { DockHeader, DockToggle, Workspace } from "@/components/workspace";
import { SourcePanel } from "@/components/source-panel";

const prompts = [
  { icon: Search01Icon, label: "every report from dr. rao" },
  { icon: ChartLineData01Icon, label: "show me the sugar readings since june" },
  { icon: File01Icon, label: "is the discharge summary in here" },
  { icon: ShieldKeyIcon, label: "which bills are missing for the claim" },
];

export default function DashboardPage() {
  const { open } = useSheet();

  return (
    <Workspace
      dock={
        <>
          <DockHeader title="Source" subtitle="Nothing cited yet" />
          <SourcePanel />
        </>
      }
    >
      <header className="flex h-13 shrink-0 items-center justify-between gap-3 border-b px-4">
        <span className="text-[0.8125rem] text-muted-foreground">
          Your record
        </span>
        <DockToggle />
      </header>

      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-8 overflow-y-auto px-6 py-10">
        <div className="flex flex-col items-center gap-4">
          <Mark size={30} />
          <div className="flex max-w-md flex-col items-center gap-2 text-center">
            <h1 className="text-[1.5rem] leading-tight font-medium tracking-tight text-balance">
              Ask the folder{" "}
              <span className="bg-marker px-1.5 pb-0.5 text-ink">anything</span>
            </h1>
            <p className="text-[0.8125rem] leading-relaxed text-muted-foreground">
              Every answer arrives with the patch of the page it was read from.
              If the record does not contain it, Parchi says so.
            </p>
          </div>
        </div>

        <div className="flex w-full max-w-2xl flex-col gap-4">
          <form
            onSubmit={(e) => e.preventDefault()}
            className="flex flex-col gap-3 rounded-2xl border bg-card p-3 transition-colors focus-within:border-ink/25"
          >
            <textarea
              rows={2}
              placeholder="what was her haemoglobin last winter?"
              className="w-full resize-none bg-transparent px-2 pt-1.5 text-[0.9375rem] outline-none placeholder:text-muted-foreground"
            />
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => open("document-upload")}
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[0.8125rem] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <HugeiconsIcon icon={Add01Icon} size={16} strokeWidth={1.8} />
                Add document
              </button>
              <button
                type="submit"
                disabled
                aria-label="Ask"
                className="inline-flex size-8 items-center justify-center rounded-full bg-ink text-paper transition-opacity disabled:opacity-30"
              >
                <HugeiconsIcon icon={ArrowUp01Icon} size={17} strokeWidth={2} />
              </button>
            </div>
          </form>

          <div className="flex flex-wrap justify-center gap-2">
            {prompts.map(({ icon, label }) => (
              <button
                key={label}
                type="button"
                className="inline-flex items-center gap-2 rounded-full border bg-card px-3.5 py-2 text-[0.8125rem] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <HugeiconsIcon icon={icon} size={15} strokeWidth={1.6} />
                {label}
              </button>
            ))}
          </div>
        </div>

        <p className="max-w-md text-center text-[0.6875rem] leading-relaxed text-muted-foreground">
          Parchi files and cites. It does not interpret results, and it will not
          tell you what a value means for a person.
        </p>
      </div>
    </Workspace>
  );
}
