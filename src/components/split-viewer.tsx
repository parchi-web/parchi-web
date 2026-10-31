"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Alert02Icon,
  PenTool01Icon,
  Loading03Icon,
  Tick02Icon,
  Cancel01Icon,
  PlusSignIcon,
} from "@hugeicons/core-free-icons";

import { useTRPC } from "@/lib/trpc/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { cn } from "@/lib/utils";

type Value = {
  id: string;
  analyte_verbatim: string;
  value_verbatim: string;
  unit_verbatim: string;
  range_verbatim: string;
  page_index: number;
  anchor_x: number;
  anchor_y: number;
  anchor_w: number;
  anchor_h: number;
};

type Unread = {
  id: string;
  text_verbatim: string;
  page_index: number;
  box_x: number;
  box_y: number;
  box_w: number;
  box_h: number;
};

type Verdict = "correct" | "wrong" | "missed";

type Review = {
  verdict: Verdict;
  read_analyte: string;
  read_value: string;
  line_verbatim: string;
  page_index: number;
};

type Claim = {
  pageIndex: number;
  readAnalyte: string;
  readValue: string;
  lineVerbatim: string;
};

function claimKey(claim: Claim): string {
  return JSON.stringify([claim.pageIndex, claim.readAnalyte, claim.readValue, claim.lineVerbatim]);
}

type Region = {
  id: string;
  page: number;
  x: number;
  y: number;
  w: number;
  h: number;
};

function regionOfValue(v: Value): Region {
  return {
    id: v.id,
    page: v.page_index,
    x: Number(v.anchor_x),
    y: Number(v.anchor_y),
    w: Number(v.anchor_w),
    h: Number(v.anchor_h),
  };
}

function regionOfUnread(u: Unread): Region {
  return {
    id: u.id,
    page: u.page_index,
    x: Number(u.box_x),
    y: Number(u.box_y),
    w: Number(u.box_w),
    h: Number(u.box_h),
  };
}

function Pages({
  documentId,
  pageCount,
  active,
  missed,
}: {
  documentId: string;
  pageCount: number;
  active: Region | null;
  missed: boolean;
}) {
  const pages = useRef<(HTMLDivElement | null)[]>([]);
  const activePage = active?.page ?? null;
  const activeId = active?.id ?? null;

  useEffect(() => {
    if (activePage === null || activeId === null) return;
    pages.current[activePage]?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [activePage, activeId]);

  return (
    <div className="flex flex-col gap-3 p-3">
      {Array.from({ length: pageCount }, (_, index) => (
        <div
          key={index}
          ref={(el) => {
            pages.current[index] = el;
          }}
          className="relative w-full overflow-hidden border bg-paper"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/api/documents/${documentId}/pages/${index}`}
            alt={`Page ${index + 1}`}
            loading={index < 2 ? "eager" : "lazy"}
            className="block w-full"
          />

          {active && active.page === index && (
            <motion.div
              layoutId="anchor-region"
              className={cn(
                "pointer-events-none absolute border",
                missed
                  ? "border-destructive/60 bg-destructive/20"
                  : "border-ink/50 bg-marker/50",
              )}
              initial={false}
              animate={{
                left: `${active.x * 100}%`,
                top: `${active.y * 100}%`,
                width: `${active.w * 100}%`,
                height: `${active.h * 100}%`,
              }}
              transition={{ type: "spring", stiffness: 420, damping: 38 }}
            />
          )}

          <span className="absolute right-1.5 bottom-1.5 bg-ink/70 px-1.5 py-0.5 text-[0.625rem] text-paper tabular-nums">
            {index + 1}
          </span>
        </div>
      ))}
    </div>
  );
}

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="truncate text-[0.625rem] text-muted-foreground">{label}</dt>
      <dd className="truncate text-[0.8125rem] tabular-nums">{children}</dd>
    </div>
  );
}

const KIND_LABEL: Record<string, string> = {
  lab_report: "Lab report",
  prescription: "Prescription",
  bill: "Bill",
  pharmacy_bill: "Pharmacy bill",
  unsure: "Unsorted",
};

const GRADE_LABEL: Record<string, string> = {
  clear: "Read clean",
  check: "Check this",
  unread: "Not read",
};

function Sorted({
  kind,
  cues,
  facility,
  doctor,
  quality,
  reasons,
  flagged,
}: {
  kind: string | null;
  cues: string[];
  facility: string;
  doctor: string;
  quality: string | null;
  reasons: string[];
  flagged: number;
}) {
  if (!kind) return null;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-3">
        <span className="truncate text-[0.875rem] font-medium">
          {KIND_LABEL[kind] ?? "Document"}
          {facility ? <span className="text-muted-foreground"> | {facility}</span> : null}
        </span>
        {flagged > 0 ? (
          <span className="shrink-0 rounded-[2px] bg-flag/10 px-1.5 py-0.5 text-[0.5625rem] tracking-[0.1em] text-flag uppercase">
            {flagged} marked wrong
          </span>
        ) : quality ? (
          <span
            className={cn(
              "shrink-0 rounded-[2px] px-1.5 py-0.5 text-[0.5625rem] tracking-[0.1em] uppercase",
              quality === "clear"
                ? "bg-marker/40 text-foreground"
                : quality === "check"
                  ? "bg-flag/10 text-flag"
                  : "bg-destructive/10 text-destructive",
            )}
          >
            {GRADE_LABEL[quality]}
          </span>
        ) : null}
      </div>
      {doctor && <span className="text-[0.75rem] text-muted-foreground">{doctor}</span>}
      {cues.length > 0 && (
        <span className="text-[0.6875rem] text-muted-foreground">
          Sorted from the printed words {cues.map((c) => `“${c}”`).join(", ")}
        </span>
      )}
      {reasons.length > 0 && (
        <ul className="flex flex-col gap-0.5 pt-0.5">
          {reasons.map((r) => (
            <li key={r} className="text-[0.6875rem] leading-relaxed text-flag">
              {r.charAt(0).toUpperCase() + r.slice(1)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Coverage({
  report,
  observedOn,
  ambiguous,
  sorted,
}: {
  report: {
    page_count: number | null;
    pages_with_text: number;
    parsers_agree: boolean;
    disagreements: unknown;
    values_admitted: number;
    lines_unread: number;
    input_class: string | null;
    engine_version: string;
    failure: string | null;
    quality?: string | null;
    quality_reasons?: unknown;
  };
  observedOn: string | null;
  ambiguous: boolean;
  sorted: {
    kind: string | null;
    cues: string[];
    facility: string;
    doctor: string;
    flagged: number;
  };
}) {
  const disagreements = Array.isArray(report.disagreements)
    ? (report.disagreements as string[])
    : [];
  const reasons = Array.isArray(report.quality_reasons)
    ? (report.quality_reasons as string[])
    : [];
  const graded = Boolean(report.quality);
  const gaps = (report.page_count ?? 0) - report.pages_with_text;
  const crossChecked = report.input_class === "native_text";
  const warnings = [
    gaps > 0
      ? `${gaps} ${gaps === 1 ? "page carries" : "pages carry"} no machine readable text. Nothing on ${gaps === 1 ? "it" : "them"} was read, and nothing was guessed.`
      : null,
    observedOn === null && !graded
      ? "No date was found on this document, so it sits outside every period Parchi can report on."
      : null,
    ambiguous
      ? "The printed date reads either way round. Day first was assumed, as Indian reports are written."
      : null,
    report.failure,
  ].filter(Boolean) as string[];
  const shownReasons = reasons.filter(
    (r) => !(ambiguous && r.includes("day first")) && !r.startsWith("text was found on"),
  );

  const notes = crossChecked
    ? disagreements.map((d) => `The two parsers described this document differently: ${d}`)
    : disagreements;

  return (
    <div className="flex flex-col gap-2.5 border bg-muted/40 px-3.5 py-3">
      <Sorted
        {...sorted}
        quality={report.quality ?? null}
        reasons={shownReasons}
      />
      <dl className={cn("grid grid-cols-4 gap-3", sorted.kind && "border-t pt-2.5")}>
        <Stat label="Dated">
          {observedOn
            ? new Date(observedOn).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })
            : "unknown"}
        </Stat>
        <Stat label="Pages">{report.page_count ?? "?"}</Stat>
        <Stat label="Anchored">{report.values_admitted}</Stat>
        <Stat label="Not read">{report.lines_unread}</Stat>
      </dl>

      {warnings.map((warning) => (
        <p
          key={warning}
          className="border-t pt-2 text-[0.6875rem] leading-relaxed text-destructive"
        >
          {warning}
        </p>
      ))}

      {notes.map((note) => (
        <p key={note} className="border-t pt-2 text-[0.6875rem] leading-relaxed text-muted-foreground">
          {note}
        </p>
      ))}

      <p className="border-t pt-2 text-[0.625rem] text-muted-foreground">
        {report.engine_version}
        {report.input_class ? ` · ${report.input_class.replace("_", " ")}` : ""}
      </p>
    </div>
  );
}

function Mark({
  icon,
  label,
  on,
  tone,
  disabled,
  onClick,
}: {
  icon: typeof Tick02Icon;
  label: string;
  on: boolean;
  tone: "marker" | "flag";
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={on}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex size-6 shrink-0 items-center justify-center border transition-colors disabled:opacity-50",
        on
          ? tone === "marker"
            ? "border-marker bg-marker text-ink"
            : "border-flag bg-flag text-paper"
          : "border-transparent text-muted-foreground/50 hover:border-border hover:text-foreground",
      )}
    >
      <HugeiconsIcon icon={icon} size={13} strokeWidth={2} />
    </button>
  );
}

export function SplitViewer({
  documentId,
  status,
  focus = null,
}: {
  documentId: string;
  status: string;
  focus?: string | null;
}) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const [activeId, setActiveId] = useState<string | null>(focus);

  const extraction = useQuery(trpc.documents.extraction.queryOptions({ documentId }));
  const view = useQuery(trpc.documents.viewUrl.queryOptions({ documentId }));
  const reread = useMutation(trpc.documents.extract.mutationOptions());
  const review = useMutation(trpc.documents.review.mutationOptions());
  const withdraw = useMutation(trpc.documents.withdrawReview.mutationOptions());

  async function refreshReviews() {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: trpc.documents.extraction.queryKey({ documentId }),
      }),
      queryClient.invalidateQueries({ queryKey: trpc.documents.correctionRate.queryKey() }),
      queryClient.invalidateQueries({ queryKey: trpc.documents.list.queryKey() }),
    ]);
  }

  async function say(claim: Claim, verdict: Verdict) {
    try {
      await review.mutateAsync({
        documentId,
        verdict,
        pageIndex: claim.pageIndex,
        readAnalyte: claim.readAnalyte,
        readValue: claim.readValue,
        lineVerbatim: claim.lineVerbatim,
      });
      await refreshReviews();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "That could not be recorded");
    }
  }

  async function unsay(claim: Claim) {
    try {
      await withdraw.mutateAsync({
        documentId,
        pageIndex: claim.pageIndex,
        readAnalyte: claim.readAnalyte,
        readValue: claim.readValue,
        lineVerbatim: claim.lineVerbatim,
      });
      await refreshReviews();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "That could not be withdrawn");
    }
  }

  async function readAgain() {
    const notice = toast.loading("Reading this document again");
    try {
      const outcome = await reread.mutateAsync({ documentId });
      await queryClient.invalidateQueries({
        queryKey: trpc.documents.extraction.queryKey({ documentId }),
      });
      setActiveId(null);
      toast.success(
        outcome.read
          ? `Read again. ${outcome.values} ${outcome.values === 1 ? "value" : "values"} anchored.`
          : outcome.reason,
        { id: notice },
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not read that again", {
        id: notice,
      });
    }
  }

  const values = (extraction.data?.values ?? []) as Value[];
  const missed = (extraction.data?.unread ?? []) as Unread[];
  const reviews = (extraction.data?.reviews ?? []) as Review[];
  const report = extraction.data?.report ?? null;

  const verdicts = new Map<string, Review>(
    reviews.map((r) => [
      claimKey({
        pageIndex: r.page_index,
        readAnalyte: r.read_analyte,
        readValue: r.read_value,
        lineVerbatim: r.line_verbatim,
      }),
      r,
    ]),
  );

  const checked = reviews.filter((r) => r.read_analyte !== "").length;
  const faulted = reviews.filter((r) => r.verdict !== "correct").length;
  const saving = review.isPending || withdraw.isPending;
  const verdict = extraction.data?.status ?? status;
  const chosenValue = values.find((v) => v.id === activeId) ?? null;
  const chosenMiss = missed.find((u) => u.id === activeId) ?? null;
  const fallback = values[0] ?? null;
  const active = chosenMiss
    ? regionOfUnread(chosenMiss)
    : chosenValue
      ? regionOfValue(chosenValue)
      : fallback
        ? regionOfValue(fallback)
        : null;
  const activeIsMissed = Boolean(chosenMiss);
  const pageCount = report?.page_count ?? null;

  return (
    <div className="grid min-h-0 flex-1 lg:grid-cols-[1.35fr_1fr]">
      <section className="flex min-h-0 flex-col border-b bg-secondary/40 lg:border-r lg:border-b-0">
        <div className="flex h-11 shrink-0 items-center justify-between border-b bg-background px-4">
          <span className="text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
            Original
          </span>
          {view.data && (
            <a
              href={view.data.url}
              target="_blank"
              rel="noreferrer"
              className="text-[0.6875rem] text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground"
            >
              open the file
            </a>
          )}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {view.isLoading ? (
            <div className="flex h-full items-center justify-center">
              <HugeiconsIcon
                icon={Loading03Icon}
                size={20}
                strokeWidth={1.6}
                className="animate-spin text-muted-foreground"
              />
            </div>
          ) : pageCount ? (
            <Pages
              documentId={documentId}
              pageCount={pageCount}
              active={active}
              missed={activeIsMissed}
            />
          ) : view.data ? (
            <div className="p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={view.data.url}
                alt="The original"
                className="block w-full border bg-paper"
              />
            </div>
          ) : (
            <div className="flex h-full items-center justify-center px-6 text-center">
              <p className="max-w-xs text-[0.75rem] leading-relaxed text-muted-foreground">
                The original could not be loaded.
              </p>
            </div>
          )}
        </div>
      </section>

      <section className="flex min-h-0 flex-col">
        <div className="flex h-11 shrink-0 items-center justify-between border-b px-4">
          <span className="text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
            Extracted
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void readAgain()}
              disabled={reread.isPending}
              className="text-[0.6875rem] text-muted-foreground underline underline-offset-4 transition-colors hover:text-foreground disabled:opacity-40"
            >
              {reread.isPending ? "reading" : "read again"}
            </button>
            <span
              className={cn(
                "px-2 py-0.5 text-[0.6875rem]",
                verdict === "filed" ? "bg-marker text-ink" : "bg-secondary text-muted-foreground",
              )}
            >
              {verdict.replace("_", " ")}
            </span>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          {report && (
            <div className="p-4 pb-3">
              <Coverage
                report={report}
                observedOn={extraction.data?.observedOn ?? null}
                ambiguous={extraction.data?.dateIsAmbiguous ?? false}
                sorted={{
                  kind: extraction.data?.kind ?? null,
                  cues: extraction.data?.kindCues ?? [],
                  facility: extraction.data?.facility ?? "",
                  doctor: extraction.data?.doctor ?? "",
                  flagged: faulted,
                }}
              />
            </div>
          )}

          {values.length > 0 && (
            <div className="flex items-baseline justify-between gap-3 border-y bg-secondary/30 px-4 py-1.5">
              <span className="text-[0.625rem] tracking-[0.1em] text-muted-foreground uppercase">
                Checked against the page
              </span>
              <span className="text-[0.6875rem] text-muted-foreground tabular-nums">
                {checked} of {values.length}
                {faulted > 0 ? (
                  <span className="text-flag">
                    {" · "}
                    {faulted} {faulted === 1 ? "correction" : "corrections"}
                  </span>
                ) : null}
              </span>
            </div>
          )}

          {extraction.isLoading ? (
            <div className="flex flex-col gap-1.5 px-4">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-11 animate-pulse bg-secondary/60" />
              ))}
            </div>
          ) : values.length === 0 ? (
            <div className="mx-4 flex gap-3 border bg-muted/40 px-3.5 py-3">
              <HugeiconsIcon
                icon={Alert02Icon}
                size={16}
                strokeWidth={1.5}
                className="mt-0.5 shrink-0 text-muted-foreground"
              />
              <p className="text-[0.75rem] leading-relaxed text-muted-foreground">
                No values were anchored in this document. Parchi stores and classifies it
                either way, and will not report a reading it could not find in the ink.
              </p>
            </div>
          ) : (
            <ul className="flex flex-col border-t">
              {values.map((v) => {
                const claim: Claim = {
                  pageIndex: v.page_index,
                  readAnalyte: v.analyte_verbatim,
                  readValue: v.value_verbatim,
                  lineVerbatim: "",
                };
                const key = claimKey(claim);
                const standing = verdicts.get(key) ?? null;
                const wrong = standing?.verdict === "wrong";

                function tap(verdict: Verdict) {
                  setActiveId(v.id);
                  if (standing?.verdict === verdict) void unsay(claim);
                  else void say(claim, verdict);
                }

                return (
                  <li key={v.id} className="border-b">
                    <div
                      className={cn(
                        "flex items-start gap-1 pr-2 transition-colors",
                        active?.id === v.id ? "bg-secondary" : "hover:bg-secondary/50",
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => setActiveId(v.id)}
                        className="grid min-w-0 flex-1 grid-cols-[1fr_auto] items-baseline gap-x-3 py-2 pl-4 text-left"
                      >
                        <span className="truncate text-[0.8125rem]">{v.analyte_verbatim}</span>
                        <span className="flex items-baseline gap-1.5">
                          <span
                            className={cn(
                              "text-[0.9375rem] leading-none font-medium tabular-nums",
                              wrong ? "text-muted-foreground line-through" : "",
                            )}
                          >
                            {v.value_verbatim}
                          </span>
                          {v.unit_verbatim && (
                            <span className="text-[0.6875rem] text-muted-foreground">
                              {v.unit_verbatim}
                            </span>
                          )}
                        </span>
                        <span className="col-span-2 text-[0.6875rem] text-muted-foreground">
                          {v.range_verbatim ? `printed range ${v.range_verbatim} · ` : ""}
                          page {v.page_index + 1}
                        </span>
                      </button>

                      <div className="flex shrink-0 items-center gap-0.5 pt-1.5">
                        <Mark
                          icon={Tick02Icon}
                          label="matches the page"
                          tone="marker"
                          on={standing?.verdict === "correct"}
                          disabled={saving}
                          onClick={() => tap("correct")}
                        />
                        <Mark
                          icon={Cancel01Icon}
                          label="does not match the page"
                          tone="flag"
                          on={wrong}
                          disabled={saving}
                          onClick={() => tap("wrong")}
                        />
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {missed.length > 0 && (
          <div className="border-t">
            <div className="flex items-center justify-between bg-destructive/5 px-4 py-2">
              <span className="text-[0.6875rem] tracking-[0.1em] text-destructive uppercase">
                Printed but not read
              </span>
              <span className="text-[0.6875rem] text-destructive tabular-nums">
                {missed.length}
              </span>
            </div>
            <ul className="flex flex-col">
              {missed.map((u) => {
                const claim: Claim = {
                  pageIndex: u.page_index,
                  readAnalyte: "",
                  readValue: "",
                  lineVerbatim: u.text_verbatim,
                };
                const key = claimKey(claim);
                const standing = verdicts.get(key) ?? null;

                return (
                  <li key={u.id} className="border-b">
                    <div
                      className={cn(
                        "flex items-start gap-1 pr-2 transition-colors",
                        active?.id === u.id ? "bg-secondary" : "hover:bg-secondary/50",
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => setActiveId(u.id)}
                        className="min-w-0 flex-1 py-2 pl-4 text-left text-[0.75rem] leading-relaxed"
                      >
                        <span className="line-clamp-2">{u.text_verbatim}</span>
                        <span className="text-[0.6875rem] text-muted-foreground">
                          page {u.page_index + 1}
                        </span>
                      </button>

                      <Mark
                        icon={PlusSignIcon}
                        label="a value is printed on this line"
                        tone="flag"
                        on={standing !== null}
                        disabled={saving}
                        onClick={() => {
                          setActiveId(u.id);
                          if (standing) void unsay(claim);
                          else void say(claim, "missed");
                        }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className="px-4 py-2.5 text-[0.6875rem] leading-relaxed text-muted-foreground">
              These lines carry text the reader could not turn into a value. Nothing on
              them reaches a briefing, so they are named rather than counted away.
            </p>
          </div>
        )}

        <div className="flex shrink-0 items-center gap-2 border-t px-4 py-2.5">
          <HugeiconsIcon
            icon={PenTool01Icon}
            size={14}
            strokeWidth={1.6}
            className="shrink-0 text-muted-foreground"
          />
          <p className="text-[0.6875rem] leading-snug text-muted-foreground">
            Ranges are the ones printed on this report. Parchi does not say what a value means
            for a person. A tick or a cross only tells Parchi how well it read this page. It
            never changes a reading.
          </p>
        </div>
      </section>
    </div>
  );
}
