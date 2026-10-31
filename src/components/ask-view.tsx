"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useMutation } from "@tanstack/react-query";
import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon, ArrowUp01Icon } from "@hugeicons/core-free-icons";

import { useTRPC } from "@/lib/trpc/client";
import { useSheet } from "@/components/sheets/use-sheet";
import { cn } from "@/lib/utils";
import type { AskResult } from "@/server/ask-record";

const SUGGESTIONS = [
  "what was her haemoglobin in march",
  "how has the sugar changed",
  "show my prescriptions",
  "what does hba1c measure",
];

type Turn = { id: number; question: string; result: AskResult | null; failed: boolean };

function day(on: string | null) {
  if (!on) return "no date on the paper";
  return new Date(on).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function Answer({ result }: { result: AskResult }) {
  return (
    <div className="flex flex-col gap-4">
      <p className={cn("text-[1.0625rem] leading-relaxed", !result.found && "text-graphite")}>
        {result.headline}
      </p>

      {result.citations.length > 0 && (
        <ol className="flex flex-col border-t border-ink/15">
          {result.citations.map((c) => (
            <li key={c.id} className="border-b border-ink/10">
              <Link
                href={`/documents/${c.documentId}${c.focus ? `?focus=${c.focus}` : ""}`}
                className="group flex items-baseline gap-3 py-2.5"
              >
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate text-[0.875rem] underline-offset-4 group-hover:underline">
                    {c.title}
                  </span>
                  <span className="truncate text-[0.6875rem] text-muted-foreground">
                    {[day(c.on), c.pageIndex !== null ? `page ${c.pageIndex + 1}` : "", c.detail]
                      .filter(Boolean)
                      .join(" | ")}
                  </span>
                </span>
                <span
                  aria-hidden
                  className="mb-1 min-w-4 flex-1 self-end border-b border-dotted border-ink/30"
                />
                {c.check && (
                  <span className="shrink-0 bg-flag/10 px-1.5 py-0.5 text-[0.5625rem] tracking-[0.1em] text-flag uppercase">
                    check the page
                  </span>
                )}
                {c.value && (
                  <span className="shrink-0 text-[0.9375rem] font-medium tabular-nums">{c.value}</span>
                )}
              </Link>
            </li>
          ))}
        </ol>
      )}

      {result.more > 0 && (
        <p className="text-[0.75rem] text-muted-foreground">and {result.more} more</p>
      )}

      {result.general && (
        <div className="border-l-2 border-ink/25 pl-3">
          <p className="text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
            General information, not from your records
          </p>
          <p className="mt-1 text-[0.875rem] leading-relaxed text-graphite">{result.general}</p>
        </div>
      )}

      {result.notes.map((n) => (
        <p key={n} className="text-[0.75rem] leading-relaxed text-muted-foreground">
          {n}
        </p>
      ))}

      {result.source === "ai" && (
        <p className="text-[0.6875rem] text-muted-foreground">
          Written by AI from the rows above, with your name left out. Every number was checked
          against them.
        </p>
      )}
    </div>
  );
}

export function AskView({ subjectId }: { subjectId: string | null }) {
  const trpc = useTRPC();
  const { open } = useSheet();
  const asking = useMutation(trpc.documents.ask.mutationOptions());
  const [draft, setDraft] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const bottom = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [turns]);

  async function send(text: string) {
    const question = text.trim();
    if (!question || !subjectId || asking.isPending) return;
    const id = Date.now();
    setDraft("");
    setTurns((all) => [...all, { id, question, result: null, failed: false }]);
    try {
      const result = await asking.mutateAsync({ subjectId, question });
      setTurns((all) => all.map((t) => (t.id === id ? { ...t, result } : t)));
    } catch {
      setTurns((all) => all.map((t) => (t.id === id ? { ...t, failed: true } : t)));
    }
  }

  const empty = turns.length === 0;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="dotted-field flex min-h-0 flex-1 flex-col overflow-y-auto">
        <div className={cn("mx-auto flex w-full max-w-2xl flex-col gap-10 px-6 py-10", empty && "my-auto")}>
          {empty && (
            <div className="flex flex-col gap-3">
              <h1 className="text-[clamp(1.75rem,3.4vw,2.5rem)] leading-[1.08] font-medium tracking-[-0.025em]">
                Ask the folder.
              </h1>
              <p className="max-w-md text-[0.875rem] leading-relaxed text-muted-foreground">
                Answers come from your filed papers and name the line they came from. If the
                papers do not say, Parchi says so. What a result means is for your doctor.
              </p>
              <ul className="mt-3 flex flex-col border-t border-ink/15">
                {SUGGESTIONS.map((s) => (
                  <li key={s} className="border-b border-ink/10">
                    <button
                      type="button"
                      onClick={() => void send(s)}
                      className="w-full py-2.5 text-left text-[0.875rem] text-graphite underline-offset-4 transition-colors hover:text-ink hover:underline"
                    >
                      {s}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {turns.map((t) => (
            <section key={t.id} className="flex flex-col gap-4">
              <p className="text-[0.8125rem] text-muted-foreground">{t.question}</p>
              {t.result ? (
                <Answer result={t.result} />
              ) : t.failed ? (
                <p className="text-[0.875rem] text-destructive">
                  That could not be searched. Try again.
                </p>
              ) : (
                <p className="animate-pulse text-[0.875rem] text-muted-foreground">
                  Looking through the folder
                </p>
              )}
            </section>
          ))}
          <div ref={bottom} />
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send(draft);
        }}
        className="shrink-0 border-t bg-paper px-6 py-3"
      >
        <div className="mx-auto flex w-full max-w-2xl items-end gap-2">
          <button
            type="button"
            aria-label="Add document"
            onClick={() => open("document-upload")}
            className="inline-flex size-9 shrink-0 items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
          >
            <HugeiconsIcon icon={Add01Icon} size={17} strokeWidth={1.8} />
          </button>
          <textarea
            rows={1}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void send(draft);
              }
            }}
            aria-label="Your question"
            placeholder="what was her haemoglobin last winter"
            className="min-h-9 flex-1 resize-none bg-transparent py-2 text-[0.9375rem] outline-none placeholder:text-muted-foreground"
          />
          <button
            type="submit"
            aria-label="Ask"
            disabled={!draft.trim() || asking.isPending || !subjectId}
            className="inline-flex size-9 shrink-0 items-center justify-center bg-ink text-paper transition-opacity disabled:opacity-30"
          >
            <HugeiconsIcon icon={ArrowUp01Icon} size={17} strokeWidth={2} />
          </button>
        </div>
      </form>
    </div>
  );
}
