"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon, File01Icon, Alert02Icon } from "@hugeicons/core-free-icons";

import { useTRPC } from "@/lib/trpc/client";
import { cn } from "@/lib/utils";

const GAP_MONTHS = 3;

function month(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", { month: "short", year: "numeric" });
}

function day(iso: string): string {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function Figure({
  value,
  label,
  muted,
}: {
  value: React.ReactNode;
  label: string;
  muted?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1 border bg-card px-4 py-3.5">
      <span
        className={cn(
          "text-[1.375rem] leading-none font-medium tabular-nums",
          muted && "text-muted-foreground",
        )}
      >
        {value}
      </span>
      <span className="text-[0.75rem] text-muted-foreground">{label}</span>
    </div>
  );
}

function Hole({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3 border-b px-4 py-3 last:border-b-0">
      <HugeiconsIcon
        icon={Alert02Icon}
        size={15}
        strokeWidth={1.7}
        className="mt-0.5 shrink-0 text-muted-foreground"
      />
      <p className="flex-1 text-[0.8125rem] leading-relaxed">{children}</p>
      {action}
    </li>
  );
}

export function CoverageView({ subjectId }: { subjectId: string | null }) {
  const trpc = useTRPC();
  const coverage = useQuery({
    ...trpc.documents.coverage.queryOptions({ subjectId: subjectId ?? "" }),
    enabled: Boolean(subjectId),
  });

  const data = coverage.data;

  if (!subjectId) {
    return (
      <p className="px-6 text-[0.8125rem] text-muted-foreground">
        Add a person before adding their records.
      </p>
    );
  }

  if (coverage.isLoading || !data) {
    return (
      <div className="grid gap-3 px-6 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-[5.25rem] animate-pulse bg-secondary/60" />
        ))}
      </div>
    );
  }

  const gaps = data.gaps.filter((g) => g.months >= GAP_MONTHS);
  const holes =
    gaps.length + (data.held.undated > 0 ? 1 : 0) + (data.unread.length > 0 ? 1 : 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-3 px-6 sm:grid-cols-2 xl:grid-cols-4">
        <Figure value={data.held.documents} label="Documents held" />
        <Figure value={data.held.pages} label="Pages" />
        <Figure
          value={
            data.from && data.to
              ? `${month(data.from)} – ${month(data.to)}`
              : "no dated record"
          }
          label="Period covered"
          muted={!data.from}
        />
        <Figure value={data.analytes.length} label="Values tracked" />
      </div>

      <div className="flex items-center justify-between gap-4 px-6">
        <p className="text-[0.8125rem] text-muted-foreground">
          A briefing to carry into an appointment, built only from these documents.
        </p>
        <Link
          href={`/summary/${subjectId}`}
          className="shrink-0 bg-primary px-3.5 py-2 text-[0.8125rem] text-primary-foreground"
        >
          Open the briefing
        </Link>
      </div>

      <section className="mx-6 border bg-card">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <span className="text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
            What Parchi does not hold
          </span>
          <span className="text-[0.6875rem] text-muted-foreground tabular-nums">
            {holes === 0 ? "nothing found" : `${holes}`}
          </span>
        </div>

        {holes === 0 ? (
          <p className="px-4 py-4 text-[0.8125rem] leading-relaxed text-muted-foreground">
            {data.held.documents === 0
              ? "Nothing is filed yet, so there is nothing to be missing. One report is enough to start."
              : "No holes in what is filed. That is a statement about these documents, not about this person's health."}
          </p>
        ) : (
          <ul className="flex flex-col">
            {gaps.map((gap) => (
              <Hole key={gap.from}>
                <span className="font-medium">
                  {month(gap.from)} – {month(gap.to)}
                </span>{" "}
                has no record at all. {gap.months} months inside a period Parchi otherwise
                covers.
              </Hole>
            ))}

            {data.held.undated > 0 && (
              <Hole>
                {data.held.undated}{" "}
                {data.held.undated === 1 ? "document states" : "documents state"} no date
                Parchi could read, so {data.held.undated === 1 ? "it sits" : "they sit"}{" "}
                outside every period above.
              </Hole>
            )}

            {data.unread.length > 0 && (
              <Hole
                action={
                  <Link
                    href="/documents"
                    className="shrink-0 text-[0.75rem] text-muted-foreground underline underline-offset-4 hover:text-foreground"
                  >
                    open
                  </Link>
                }
              >
                {data.unread.length}{" "}
                {data.unread.length === 1 ? "document is" : "documents are"} held but not
                read. Nothing on{" "}
                {data.unread.length === 1 ? "that page is" : "those pages is"} part of
                anything above.
              </Hole>
            )}
          </ul>
        )}
      </section>

      <section className="mx-6 mb-8 border bg-card">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <span className="text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
            Values held
          </span>
          <span className="text-[0.6875rem] text-muted-foreground">
            read from the page, never computed
          </span>
        </div>

        {data.analytes.length === 0 ? (
          <div className="flex flex-col items-center gap-4 px-6 py-10 text-center">
            <HugeiconsIcon
              icon={File01Icon}
              size={24}
              strokeWidth={1.3}
              className="text-muted-foreground"
            />
            <p className="max-w-xs text-[0.8125rem] leading-relaxed text-muted-foreground">
              No values read yet. One report is enough to start.
            </p>
            <Link
              href="/documents?sheet=document-upload"
              className="inline-flex items-center gap-1.5 bg-primary px-3.5 py-2 text-[0.8125rem] text-primary-foreground"
            >
              <HugeiconsIcon icon={Add01Icon} size={15} strokeWidth={2} />
              Add a document
            </Link>
          </div>
        ) : (
          <ul className="flex flex-col">
            {data.analytes.map((a) => (
              <li
                key={a.analyte}
                className="grid grid-cols-[1fr_auto_auto] items-baseline gap-x-4 border-b px-4 py-2 last:border-b-0"
              >
                <span className="truncate text-[0.8125rem]">{a.analyte}</span>
                <span className="text-[0.6875rem] text-muted-foreground">
                  {a.lastSeen ? day(a.lastSeen) : "undated"}
                </span>
                <span className="w-20 text-right text-[0.75rem] text-muted-foreground tabular-nums">
                  {a.readings} {a.readings === 1 ? "reading" : "readings"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
