"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { HugeiconsIcon } from "@hugeicons/react";
import { File01Icon, Delete02Icon, Alert02Icon } from "@hugeicons/core-free-icons";
import { toast } from "sonner";

import { useTRPC } from "@/lib/trpc/client";
import { formatBytes } from "@/lib/upload";
import { Workspace } from "@/components/workspace";
import { UploadButton } from "@/components/upload-button";
import { cn } from "@/lib/utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

type Status =
  | "received"
  | "scanning"
  | "classified"
  | "extracting"
  | "needs_review"
  | "filed"
  | "failed";

const STATUS_LABEL: Record<Status, string> = {
  received: "Received",
  scanning: "Queued to read",
  classified: "Classified",
  extracting: "Reading",
  needs_review: "Needs a look",
  filed: "Filed",
  failed: "Not filed",
};

const CLASS_LABEL: Record<string, string> = {
  native_text: "Digital PDF",
  scan: "Scan",
  photo: "Photo",
};

type Kind = "lab_report" | "prescription" | "bill" | "pharmacy_bill" | "unsure";

type Grade = "clear" | "check" | "unread";

const KIND_LABEL: Record<Kind, string> = {
  lab_report: "Lab report",
  prescription: "Prescription",
  bill: "Bill",
  pharmacy_bill: "Pharmacy bill",
  unsure: "Unsorted",
};

const FILTERS: { key: Kind | "all"; label: string }[] = [
  { key: "all", label: "All" },
  { key: "lab_report", label: "Lab reports" },
  { key: "prescription", label: "Prescriptions" },
  { key: "bill", label: "Bills" },
  { key: "pharmacy_bill", label: "Pharmacy bills" },
  { key: "unsure", label: "Unsorted" },
];

const GRADE_LABEL: Record<Grade, string> = {
  clear: "Read clean",
  check: "Check this",
  unread: "Not read",
};

function gradeOf(row: { document_extractions: unknown }): Grade | null {
  const joined = row.document_extractions as { quality: Grade | null } | { quality: Grade | null }[] | null;
  const one = Array.isArray(joined) ? joined[0] : joined;
  return one?.quality ?? null;
}

function flaggedOf(row: { value_reviews: unknown }): number {
  const reviews = (row.value_reviews ?? []) as { verdict: string }[];
  return reviews.filter((r) => r.verdict !== "correct").length;
}

function FlaggedPill({ count }: { count: number }) {
  return (
    <span className="rounded-[2px] bg-flag/10 px-1.5 py-0.5 text-[0.5625rem] tracking-[0.1em] text-flag uppercase">
      {count} marked wrong
    </span>
  );
}

function GradePill({ grade }: { grade: Grade }) {
  return (
    <span
      className={cn(
        "rounded-[2px] px-1.5 py-0.5 text-[0.5625rem] tracking-[0.1em] uppercase",
        grade === "clear"
          ? "bg-marker/40 text-foreground"
          : grade === "check"
            ? "bg-flag/10 text-flag"
            : "bg-destructive/10 text-destructive",
      )}
    >
      {GRADE_LABEL[grade]}
    </span>
  );
}

function StatusPill({ status }: { status: Status }) {
  return (
    <span
      className={cn(
        "rounded-[2px] px-1.5 py-0.5 text-[0.5625rem] tracking-[0.1em] uppercase",
        status === "failed"
          ? "bg-destructive/10 text-destructive"
          : status === "filed"
            ? "bg-marker/40 text-foreground"
            : "bg-secondary text-muted-foreground",
      )}
    >
      {STATUS_LABEL[status]}
    </span>
  );
}

export function DocumentsView() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();

  const documents = useQuery(trpc.documents.list.queryOptions());
  const budget = useQuery(trpc.documents.budget.queryOptions());
  const fidelity = useQuery(trpc.documents.correctionRate.queryOptions());
  const discard = useMutation(trpc.documents.discard.mutationOptions());
  const [filter, setFilter] = useState<Kind | "all">("all");

  async function remove(id: string, pages: number | null) {
    const notice = toast.loading("Deleting this document");
    try {
      await discard.mutateAsync({ documentId: id });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: trpc.documents.list.queryKey() }),
        queryClient.invalidateQueries({ queryKey: trpc.documents.counts.queryKey() }),
        queryClient.invalidateQueries({ queryKey: trpc.documents.budget.queryKey() }),
      ]);
      toast.success(
        pages
          ? `Deleted. ${pages} ${pages === 1 ? "page is" : "pages are"} back in this month's ${budget.data?.perMonth ?? 200}.`
          : "Deleted.",
        { id: notice },
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not remove that", {
        id: notice,
      });
    }
  }

  const all = documents.data ?? [];
  const rows = filter === "all" ? all : all.filter((d) => (d.kind ?? "unsure") === filter);
  const rate = fidelity.data ?? null;

  return (
    <Workspace>
      <header className="flex h-13 shrink-0 items-center justify-between gap-3 border-b px-4">
        <span className="text-[0.8125rem] text-muted-foreground">Documents</span>
        {budget.data && (
          <span className="text-[0.75rem] text-muted-foreground tabular-nums">
            {budget.data.remaining} of {budget.data.perMonth} pages left
          </span>
        )}
      </header>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <div className="flex flex-wrap items-start justify-between gap-4 px-6 py-6">
          <div className="flex flex-col gap-2">
            <h1 className="text-[1.625rem] leading-none font-medium tracking-tight">
              Documents
            </h1>
            <p className="max-w-xl text-[0.8125rem] leading-relaxed text-muted-foreground">
              Every report, prescription and bill. The original is stored
              untouched, and every reading you check stays tied to its page.
            </p>
          </div>
          <UploadButton />
        </div>

        {documents.isLoading ? (
          <div className="flex flex-col gap-px px-6">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-md bg-secondary/60" />
            ))}
          </div>
        ) : all.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-5 px-6 pb-10 text-center">
            <HugeiconsIcon
              icon={File01Icon}
              size={30}
              strokeWidth={1.3}
              className="text-muted-foreground"
            />
            <div className="flex max-w-sm flex-col gap-1.5">
              <p className="text-[0.9375rem] font-medium">No documents yet</p>
              <p className="text-[0.8125rem] leading-relaxed text-muted-foreground">
                Photograph the folder you are already carrying. Handwriting is
                filed and classified, never guessed at.
              </p>
            </div>
            <UploadButton />
          </div>
        ) : (
          <>
            {rate && rate.reportsReviewed > 0 && (
              <div className="mx-6 mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border px-4 py-2.5">
                <span className="text-[0.6875rem] leading-relaxed text-muted-foreground">
                  {rate.corrections} {rate.corrections === 1 ? "correction" : "corrections"} across{" "}
                  {rate.reportsReviewed}{" "}
                  {rate.reportsReviewed === 1 ? "report" : "reports"} you have checked against the
                  page.
                </span>
                <span className="flex items-baseline gap-2 text-[0.75rem] tabular-nums">
                  <span
                    className={cn(
                      "font-medium",
                      rate.perReport !== null && rate.perReport > rate.target ? "text-flag" : "",
                    )}
                  >
                    {rate.perReport?.toFixed(2) ?? "0.00"}
                  </span>
                  <span className="text-[0.6875rem] text-muted-foreground">
                    per report, against {rate.target.toFixed(2)}
                  </span>
                </span>
              </div>
            )}
            <div role="tablist" className="flex flex-wrap gap-1 px-6 pb-3">
              {FILTERS.filter(
                (f) => f.key === "all" || all.some((d) => (d.kind ?? "unsure") === f.key),
              ).map((f) => (
                <button
                  key={f.key}
                  role="tab"
                  aria-selected={filter === f.key}
                  onClick={() => setFilter(f.key)}
                  className={cn(
                    "rounded-[2px] px-2 py-1 text-[0.75rem] transition-colors",
                    filter === f.key
                      ? "bg-secondary text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <ul className="flex flex-col border-t">
            {rows.map((d) => (
              <li
                key={d.id}
                className="group flex flex-col gap-1.5 border-b px-6 py-3.5"
              >
                <div className="flex items-center gap-3">
                  <HugeiconsIcon
                    icon={File01Icon}
                    size={16}
                    strokeWidth={1.5}
                    className="shrink-0 text-muted-foreground"
                  />
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/documents/${d.id}`}
                      className="inline-block max-w-full truncate align-middle text-[0.8125rem] underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
                    >
                      {d.kind ? KIND_LABEL[d.kind as Kind] : "Document"}
                      {d.facility_verbatim ? ` | ${d.facility_verbatim}` : ""}
                    </Link>
                    <p className="truncate text-[0.6875rem] text-muted-foreground">
                      {[
                        d.doctor_verbatim,
                        d.observed_on
                          ? new Date(d.observed_on).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })
                          : null,
                        d.input_class ? CLASS_LABEL[d.input_class] : null,
                        d.page_count
                          ? `${d.page_count} ${d.page_count === 1 ? "page" : "pages"}`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(" | ")}
                    </p>
                  </div>
                  {flaggedOf(d) > 0 ? (
                    <FlaggedPill count={flaggedOf(d)} />
                  ) : gradeOf(d) ? (
                    <GradePill grade={gradeOf(d) as Grade} />
                  ) : (
                    <StatusPill status={d.status as Status} />
                  )}
                  <span className="w-16 shrink-0 text-right text-[0.75rem] text-muted-foreground tabular-nums">
                    {formatBytes(d.byte_size)}
                  </span>
                  <span className="w-16 shrink-0 text-right text-[0.75rem] text-muted-foreground">
                    {new Date(d.created_at).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                    })}
                  </span>
                  <AlertDialog>
                    <AlertDialogTrigger
                      aria-label="Remove document"
                      className="shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:text-destructive focus-visible:opacity-100"
                    >
                      <HugeiconsIcon icon={Delete02Icon} size={15} strokeWidth={1.6} />
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogTitle>Remove this document?</AlertDialogTitle>
                      <AlertDialogDescription>
                        The original file is deleted from storage, along with every
                        value read from it. Nothing about it can be recovered, and it
                        stops counting towards anything this record answers.
                        {d.page_count
                          ? ` Its ${d.page_count} ${d.page_count === 1 ? "page goes" : "pages go"} back into this month's ${budget.data?.perMonth ?? 200}.`
                          : ""}
                      </AlertDialogDescription>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Keep it</AlertDialogCancel>
                        <AlertDialogAction
                          disabled={discard.isPending}
                          onClick={() => void remove(d.id, d.page_count)}
                        >
                          Delete for good
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>

                {d.rejected_reason && (
                  <p className="flex items-center gap-2 pl-7 text-[0.6875rem] text-destructive">
                    <HugeiconsIcon icon={Alert02Icon} size={12} strokeWidth={1.8} />
                    {d.rejected_reason}
                  </p>
                )}
              </li>
            ))}
            </ul>
          </>
        )}
      </div>
    </Workspace>
  );
}
