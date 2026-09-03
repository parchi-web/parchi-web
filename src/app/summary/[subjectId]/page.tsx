import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { api } from "@/lib/trpc/server";
import { PrintButton } from "@/components/print-button";

export const metadata: Metadata = { title: "Briefing" };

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

const CLASS_LABEL: Record<string, string> = {
  native_text: "Digital PDF",
  scan: "Scan",
  photo: "Photo",
};

export default async function SummaryPage({
  params,
}: {
  params: Promise<{ subjectId: string }>;
}) {
  const { subjectId } = await params;
  const trpc = await api();

  const people = await trpc.subjects.list();
  const person = people.find((p) => p.subject?.id === subjectId)?.subject;
  if (!person) notFound();

  const summary = await trpc.documents.summary({ subjectId });
  const coverage = summary.coverage;
  const gaps = coverage.gaps.filter((g) => g.months >= GAP_MONTHS);

  return (
    <main className="mx-auto min-h-dvh max-w-[52rem] bg-paper px-8 py-10 text-ink print:px-0 print:py-0">
      <div className="mb-8 flex items-center justify-between gap-4 print:hidden">
        <Link
          href="/dashboard"
          className="text-[0.8125rem] text-muted-foreground underline underline-offset-4 hover:text-foreground"
        >
          back to Parchi
        </Link>
        <PrintButton />
      </div>

      <header className="flex flex-col gap-1 border-b-2 border-ink pb-3">
        <h1 className="text-[1.25rem] leading-tight font-medium tracking-tight">
          The documents Parchi holds for {person.fullName || "this person"}
        </h1>
        <p className="text-[0.8125rem] text-muted-foreground">
          {coverage.held.documents}{" "}
          {coverage.held.documents === 1 ? "document" : "documents"}
          {coverage.from && coverage.to
            ? ` · ${month(coverage.from)} – ${month(coverage.to)}`
            : ""}
          {" · prepared "}
          {day(new Date().toISOString())}
        </p>
      </header>

      <section className="mt-5 border border-ink px-4 py-3">
        <h2 className="text-[0.6875rem] tracking-[0.14em] uppercase">Not held</h2>
        <ul className="mt-2 flex flex-col gap-1 text-[0.8125rem] leading-relaxed">
          {gaps.map((gap) => (
            <li key={gap.from}>
              No record at all between {month(gap.from)} and {month(gap.to)} ·{" "}
              {gap.months} months
            </li>
          ))}
          {coverage.held.undated > 0 && (
            <li>
              {coverage.held.undated}{" "}
              {coverage.held.undated === 1 ? "document carries" : "documents carry"} no
              readable date and {coverage.held.undated === 1 ? "is" : "are"} not placed
              above
            </li>
          )}
          {coverage.unread.length > 0 && (
            <li>
              {coverage.unread.length}{" "}
              {coverage.unread.length === 1 ? "document is" : "documents are"} held but
              could not be read
            </li>
          )}
          {summary.generated && summary.unreadCount > 0 && (
            <li>
              {summary.unreadCount}{" "}
              {summary.unreadCount === 1 ? "printed line" : "printed lines"} could not be
              turned into a reading and {summary.unreadCount === 1 ? "is" : "are"} listed
              at the end of this page
            </li>
          )}
          <li>No medication list was found in any document</li>
          {gaps.length === 0 &&
            coverage.held.undated === 0 &&
            coverage.unread.length === 0 && (
              <li>Nothing missing from the period above. Only that period.</li>
            )}
        </ul>
      </section>

      {!summary.generated ? (
        <section className="mt-5 border border-ink px-4 py-4">
          <h2 className="text-[0.6875rem] tracking-[0.14em] uppercase">
            No briefing was generated
          </h2>
          <p className="mt-2 text-[0.8125rem] leading-relaxed">{summary.reason}</p>
        </section>
      ) : (
        <>
          <section className="mt-6">
            <div className="flex items-baseline justify-between gap-4 border-b border-ink pb-1">
              <h2 className="text-[0.6875rem] tracking-[0.14em] uppercase">Changed</h2>
              <span className="text-[0.6875rem] text-muted-foreground">
                the same measurement on two or more documents
              </span>
            </div>
            {summary.trends.length > 0 ? (
              <ul className="flex flex-col">
                {summary.trends.map((t) => (
                  <li
                    key={t.analyte}
                    className="flex items-baseline justify-between gap-4 border-b border-ink/15 py-1.5 text-[0.8125rem]"
                  >
                    <span>{t.analyte}</span>
                    <span className="tabular-nums">
                      {t.firstValue}{" "}
                      <span className="text-muted-foreground">({month(t.firstOn)})</span> →{" "}
                      {t.lastValue}
                      {t.unit ? ` ${t.unit}` : ""}{" "}
                      <span className="text-muted-foreground">({month(t.lastOn)})</span>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-2 text-[0.8125rem] leading-relaxed">
                Nothing in these documents could be compared over time. Each laboratory
                prints the same measurement under its own name, and Parchi will not treat
                two spellings as one measurement until it is told they are the same. Until
                then this page can say what each report holds, but not what moved.
              </p>
            )}
          </section>

          {summary.unread.length > 0 && (
            <section className="mt-6">
              <div className="flex items-baseline justify-between gap-4 border-b border-ink pb-1">
                <h2 className="text-[0.6875rem] tracking-[0.14em] uppercase">
                  Printed but not read
                </h2>
                <span className="text-[0.6875rem] text-muted-foreground">
                  shown in full, unedited
                </span>
              </div>
              <ul className="flex flex-col">
                {summary.unread.map((u, index) => (
                  <li
                    key={`${u.documentId}-${index}`}
                    className="flex items-baseline justify-between gap-4 border-b border-ink/15 py-1.5 text-[0.8125rem]"
                  >
                    <span>{u.text}</span>
                    <span className="shrink-0 text-[0.75rem] text-muted-foreground">
                      {u.observedOn ? day(u.observedOn) : "undated"} · page{" "}
                      {u.pageIndex + 1}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="mt-6">
            <div className="flex items-baseline justify-between gap-4 border-b border-ink pb-1">
              <h2 className="text-[0.6875rem] tracking-[0.14em] uppercase">Documents</h2>
              <span className="text-[0.6875rem] text-muted-foreground">
                {summary.eventsShown} of {summary.eventsTotal}
              </span>
            </div>
            <ul className="flex flex-col">
              {summary.events.map((e) => (
                <li
                  key={e.documentId}
                  className="flex items-baseline justify-between gap-4 border-b border-ink/15 py-1.5 text-[0.8125rem]"
                >
                  <span>
                    {day(e.observedOn)}
                    {e.ambiguousDate ? " (date reads either way round)" : ""}
                  </span>
                  <span className="text-[0.75rem] text-muted-foreground">
                    {e.inputClass ? (CLASS_LABEL[e.inputClass] ?? "Document") : "Document"}
                    {e.pages ? ` · ${e.pages} ${e.pages === 1 ? "page" : "pages"}` : ""} ·{" "}
                    {e.readings} {e.readings === 1 ? "reading" : "readings"}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-6">
            <div className="flex items-baseline justify-between gap-4 border-b border-ink pb-1">
              <h2 className="text-[0.6875rem] tracking-[0.14em] uppercase">
                Every value, as printed
              </h2>
              <span className="text-[0.6875rem] text-muted-foreground">
                {summary.rule}
              </span>
            </div>
            <table className="w-full text-[0.8125rem]">
              <tbody>
                {summary.values.map((v) => (
                  <tr key={v.valueId} className="border-b border-ink/15">
                    <td className="py-1.5 pr-3">{v.analyte}</td>
                    <td className="w-24 py-1.5 pr-2 text-right font-medium tabular-nums">
                      {v.value}
                      {v.unit ? ` ${v.unit}` : ""}
                    </td>
                    <td className="w-36 py-1.5 pr-2 text-[0.75rem] text-muted-foreground">
                      {v.range ? `printed ${v.range}` : ""}
                    </td>
                    <td className="w-28 py-1.5 text-right text-[0.75rem] text-muted-foreground">
                      {v.observedOn ? day(v.observedOn) : "undated"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {!summary.compresses && (
            <section className="mt-5 border border-ink px-4 py-3">
              <h2 className="text-[0.6875rem] tracking-[0.14em] uppercase">
                This briefing shortens nothing
              </h2>
              <p className="mt-2 text-[0.8125rem] leading-relaxed">
                It restates one report and holds nothing back, so the original is the
                better document to hand over. A briefing earns its place across a folder,
                where the alternative is reading every page.
              </p>
            </section>
          )}

          <section className="mt-5 border border-ink px-4 py-3">
            <h2 className="text-[0.6875rem] tracking-[0.14em] uppercase">
              Not in this briefing
            </h2>
            <ul className="mt-2 flex flex-col gap-1 text-[0.8125rem] leading-relaxed">
              {summary.valuesTotal > summary.valuesShown && (
                <li>
                  {summary.valuesTotal - summary.valuesShown} earlier readings of the
                  values above
                </li>
              )}
              {summary.eventsTotal > summary.eventsShown && (
                <li>{summary.eventsTotal - summary.eventsShown} older documents</li>
              )}
              {summary.analytesTotal > summary.valuesShown && (
                <li>
                  {summary.analytesTotal - summary.valuesShown} further values that did
                  not fit on this page
                </li>
              )}
              {summary.unreadCount > 0 && (
                <li>
                  Whatever those {summary.unreadCount} unread{" "}
                  {summary.unreadCount === 1 ? "line says" : "lines say"}. They are
                  reproduced above, not interpreted
                </li>
              )}
              {summary.valuesTotal === summary.valuesShown &&
                summary.eventsTotal === summary.eventsShown &&
                summary.unreadCount === 0 &&
                summary.analytesTotal <= summary.valuesShown && (
                  <li>Nothing. Every reading Parchi holds is on this page.</li>
                )}
            </ul>
          </section>
        </>
      )}

      <footer className="mt-6 border-t border-ink pt-3 text-[0.6875rem] leading-relaxed text-muted-foreground">
        This states what these documents say, exactly as they print it. It is not a
        medical history, nothing on it is interpreted, and no value here has been
        calculated. Every reading was found in the ink of the page it is attributed to.
      </footer>
    </main>
  );
}
