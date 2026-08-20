import { Bracket } from "@/components/landing/chrome";

type Entry = {
  year: string;
  date: string;
  kind: string;
  origin: string;
  pages: string;
  analyte?: string;
  value?: string;
  unit?: string;
  state?: "read" | "flagged" | "unread";
  note?: string;
};

const ENTRIES: Entry[] = [
  {
    year: "2019",
    date: "22 Jan",
    kind: "Prescription",
    origin: "Dr S. Menon, Ruby Hall",
    pages: "1 page",
    state: "unread",
    note: "Handwritten. Filed and searchable, never auto read.",
  },
  {
    year: "2021",
    date: "08 Aug",
    kind: "Discharge summary",
    origin: "Sahyadri Hospital",
    pages: "14 pages",
    state: "read",
    note: "Every page accounted for. None silently skipped.",
  },
  {
    year: "2023",
    date: "19 Nov",
    kind: "Complete blood count",
    origin: "Sunrise Pathology",
    pages: "4 pages",
    analyte: "Haemoglobin",
    value: "13.1",
    unit: "g/dL",
    state: "read",
  },
  {
    year: "2025",
    date: "02 Jun",
    kind: "Complete blood count",
    origin: "Lal Path, Kothrud",
    pages: "3 pages",
    analyte: "Haemoglobin",
    value: "12.4",
    unit: "g/dL",
    state: "read",
  },
  {
    year: "2026",
    date: "14 Mar",
    kind: "Complete blood count",
    origin: "Sunrise Pathology",
    pages: "4 pages",
    analyte: "Haemoglobin",
    value: "9.2",
    unit: "g/dL",
    state: "flagged",
    note: "Outside the range printed on that report. Parchi stops there.",
  },
];

function StateChip({ state }: { state: Entry["state"] }) {
  if (state === "flagged") {
    return (
      <span className="rounded-[2px] bg-flag px-1.5 py-0.5 text-[0.5625rem] tracking-[0.1em] text-paper uppercase">
        Outside printed range
      </span>
    );
  }
  if (state === "unread") {
    return (
      <span className="rounded-[2px] border border-ink/20 px-1.5 py-0.5 text-[0.5625rem] tracking-[0.1em] text-pencil uppercase">
        Not read
      </span>
    );
  }
  return (
    <span className="rounded-[2px] bg-ink/[0.07] px-1.5 py-0.5 text-[0.5625rem] tracking-[0.1em] text-graphite uppercase">
      Anchored
    </span>
  );
}

export function FolderTimeline() {
  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-3">
        <Bracket className="text-pencil">The folder, in order</Bracket>
        <h2 className="max-w-xl text-[clamp(1.75rem,3.4vw,2.5rem)] leading-[1.05] font-bold tracking-[-0.02em] text-balance">
          Four labs. Three cities. One line.
        </h2>
        <p className="max-w-lg text-[0.9375rem] leading-relaxed text-graphite">
          The paper already holds the story. It is just spread across a decade,
          in different handwriting, in no order at all.
        </p>
      </div>

      <ol className="relative flex flex-col">
        <span
          aria-hidden
          className="rule-dashed-y absolute top-2 bottom-2 left-[4.75rem] w-px sm:left-[6.5rem]"
        />

        {ENTRIES.map((e) => (
          <li key={`${e.year}-${e.date}`} className="relative grid grid-cols-[4.75rem_1fr] gap-5 py-5 sm:grid-cols-[6.5rem_1fr] sm:gap-8">
            <div className="flex flex-col items-start pt-1">
              <span className="text-[0.9375rem] font-semibold tabular-nums">
                {e.year}
              </span>
              <span className="text-[0.6875rem] text-pencil">{e.date}</span>
            </div>

            <div className="relative">
              <span
                aria-hidden
                className={`absolute top-3 -left-[1.5625rem] size-2 rounded-full sm:-left-[2.0625rem] ${
                  e.state === "flagged"
                    ? "bg-flag"
                    : e.state === "unread"
                      ? "border border-ink/25 bg-paper"
                      : "bg-marker"
                }`}
              />

              <div className="flex flex-col gap-2 border border-ink/10 bg-paper p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <span className="text-[0.9375rem] font-medium">{e.kind}</span>
                  <StateChip state={e.state} />
                </div>

                <div className="flex flex-wrap items-baseline gap-x-3 text-[0.75rem] text-pencil">
                  <span>{e.origin}</span>
                  <span aria-hidden>·</span>
                  <span>{e.pages}</span>
                </div>

                {e.analyte && (
                  <div className="mt-1 flex items-baseline justify-between gap-4 border-t border-ink/10 pt-3">
                    <span className="text-[0.8125rem] text-graphite">
                      {e.analyte}
                    </span>
                    <span className="flex items-baseline gap-1.5">
                      <span
                        className={`text-[1.25rem] leading-none font-semibold tabular-nums ${
                          e.state === "flagged" ? "text-flag" : ""
                        }`}
                      >
                        {e.value}
                      </span>
                      <span className="text-[0.6875rem] text-pencil">
                        {e.unit}
                      </span>
                    </span>
                  </div>
                )}

                {e.note && (
                  <p className="text-[0.75rem] leading-relaxed text-pencil">
                    {e.note}
                  </p>
                )}
              </div>
            </div>
          </li>
        ))}
      </ol>

      <p className="max-w-lg text-[0.8125rem] leading-relaxed text-graphite">
        Parchi puts those five haemoglobin readings on one line, each still
        pointing at the page it came from. It does not tell you what the fall
        means. That conversation belongs to a doctor.
      </p>
    </div>
  );
}
