"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { HugeiconsIcon } from "@hugeicons/react";
import { ChartLineData01Icon } from "@hugeicons/core-free-icons";

import { useTRPC } from "@/lib/trpc/client";
import type { TrendReading, Trends } from "@/server/coverage";

const WIDTH = 560;
const HEIGHT = 96;
const PAD_X = 10;
const PAD_Y = 12;
const SHOWN = 6;

function day(on: string) {
  return new Date(on).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function month(on: string) {
  return new Date(on).toLocaleDateString("en-IN", { month: "short", year: "numeric" });
}

function Chart({ readings, label }: { readings: TrendReading[]; label: string }) {
  const router = useRouter();
  const [hover, setHover] = useState<number | null>(null);

  const times = readings.map((r) => new Date(r.on).getTime());
  const t0 = Math.min(...times);
  const t1 = Math.max(...times);
  const values = readings.flatMap((r) =>
    [r.amount, r.low, r.high].filter((v): v is number => v !== null),
  );
  const v0 = Math.min(...values);
  const v1 = Math.max(...values);
  const span = v1 - v0 || Math.abs(v1) || 1;
  const lo = v0 - span * 0.12;
  const hi = v1 + span * 0.12;

  const x = (t: number) =>
    t1 === t0 ? WIDTH / 2 : PAD_X + ((t - t0) / (t1 - t0)) * (WIDTH - PAD_X * 2);
  const y = (v: number) => PAD_Y + (1 - (v - lo) / (hi - lo)) * (HEIGHT - PAD_Y * 2);

  const points = readings.map((r) => ({ r, cx: x(new Date(r.on).getTime()), cy: y(r.amount) }));
  const path = points.map((p, i) => `${i ? "L" : "M"}${p.cx},${p.cy}`).join(" ");
  const active = hover === null ? null : (points[hover] ?? null);
  const first = readings[0];
  const last = readings[readings.length - 1];

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="h-24 w-full overflow-visible"
        role="img"
        aria-label={
          first && last
            ? `${label}, ${readings.length} readings from ${day(first.on)} to ${day(last.on)}`
            : label
        }
        onMouseLeave={() => setHover(null)}
      >
        <line
          x1={0}
          x2={WIDTH}
          y1={HEIGHT - PAD_Y / 2}
          y2={HEIGHT - PAD_Y / 2}
          className="stroke-ink/15"
          strokeWidth={1}
        />
        {points.map(({ r, cx }, i) =>
          r.low !== null && r.high !== null ? (
            <rect
              key={`band-${r.valueId}`}
              x={cx - 5}
              y={y(r.high)}
              width={10}
              height={Math.max(1, y(r.low) - y(r.high))}
              rx={2}
              className={hover === i ? "fill-drape" : "fill-drape/60"}
            />
          ) : null,
        )}
        <path d={path} fill="none" className="stroke-ink" strokeWidth={2} strokeLinejoin="round" />
        {active && (
          <line
            x1={active.cx}
            x2={active.cx}
            y1={PAD_Y / 2}
            y2={HEIGHT - PAD_Y / 2}
            className="stroke-ink/25"
            strokeWidth={1}
            strokeDasharray="2 3"
          />
        )}
        {points.map(({ r, cx, cy }, i) => (
          <g key={r.valueId}>
            <circle
              cx={cx}
              cy={cy}
              r={hover === i ? 5 : 4}
              className="fill-ink stroke-card"
              strokeWidth={2}
            />
            <circle
              cx={cx}
              cy={cy}
              r={14}
              className="cursor-pointer fill-transparent"
              onMouseEnter={() => setHover(i)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              onClick={() => router.push(`/documents/${r.documentId}`)}
              tabIndex={0}
              role="link"
              aria-label={`${r.printed} on ${day(r.on)}, open the report`}
              onKeyDown={(e) => {
                if (e.key === "Enter") router.push(`/documents/${r.documentId}`);
              }}
            />
          </g>
        ))}
      </svg>

      {active && (
        <div
          className="pointer-events-none absolute top-0 z-10 flex -translate-x-1/2 -translate-y-full flex-col gap-0.5 border bg-card px-2.5 py-1.5 whitespace-nowrap shadow-sm"
          style={{ left: `${(active.cx / WIDTH) * 100}%` }}
        >
          <span className="text-[0.8125rem] font-medium tabular-nums">{active.r.printed}</span>
          <span className="text-[0.6875rem] text-muted-foreground">
            {day(active.r.on)} | page {active.r.pageIndex + 1}
          </span>
          {active.r.range && (
            <span className="text-[0.6875rem] text-muted-foreground">
              printed range {active.r.range}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function Series({ s }: { s: Trends["series"][number] }) {
  const first = s.readings[0];
  const last = s.readings[s.readings.length - 1];
  const recent = s.readings.slice(-SHOWN).reverse();
  const earlier = s.readings.length - recent.length;
  if (!first || !last) return null;

  return (
    <li className="flex flex-col gap-3 border-b px-6 py-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <div className="flex items-baseline gap-2">
          <h2 className="text-[0.9375rem] font-medium">{s.measurement}</h2>
          {s.unit && <span className="text-[0.75rem] text-muted-foreground">{s.unit}</span>}
        </div>
        <span className="text-[0.75rem] tabular-nums">
          {first.printed} <span className="text-muted-foreground">({month(first.on)})</span> to{" "}
          {last.printed} <span className="text-muted-foreground">({month(last.on)})</span>
        </span>
      </div>

      <Chart readings={s.readings} label={s.measurement} />

      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {recent.map((r) => (
          <Link
            key={r.valueId}
            href={`/documents/${r.documentId}`}
            className="text-[0.6875rem] text-muted-foreground tabular-nums underline-offset-4 hover:text-foreground hover:underline"
          >
            <span className="text-foreground">{r.printed}</span> {day(r.on)}
          </Link>
        ))}
        {earlier > 0 && (
          <span className="text-[0.6875rem] text-muted-foreground">and {earlier} earlier</span>
        )}
      </div>

      {s.spellings.length > 1 && (
        <p className="text-[0.6875rem] text-muted-foreground">
          Joined because the reports print it as {s.spellings.map((p) => `“${p}”`).join(", ")}
        </p>
      )}
    </li>
  );
}

export function TrendsView({ subjectId }: { subjectId: string | null }) {
  const trpc = useTRPC();
  const trends = useQuery({
    ...trpc.documents.trends.queryOptions({ subjectId: subjectId ?? "" }),
    enabled: Boolean(subjectId),
  });

  if (!subjectId) {
    return (
      <p className="px-6 text-[0.8125rem] text-muted-foreground">
        Add a person first, then their reports can be compared over time.
      </p>
    );
  }

  if (trends.isLoading) {
    return (
      <div className="flex flex-col gap-px px-6">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-36 animate-pulse rounded-md bg-secondary/60" />
        ))}
      </div>
    );
  }

  const data = trends.data;
  if (!data) return null;

  const notes = [
    data.once > 0
      ? `${data.once} ${data.once === 1 ? "test appears" : "tests appear"} on only one dated report, so ${data.once === 1 ? "it has" : "they have"} nothing to compare with yet.`
      : null,
    data.split.length > 0
      ? `${data.split.join(", ")} ${data.split.length === 1 ? "was" : "were"} printed in different units on different reports. Those readings are kept apart rather than converted.`
      : null,
    data.undated > 0
      ? `${data.undated} ${data.undated === 1 ? "test sits" : "tests sit"} on reports with no readable date, so ${data.undated === 1 ? "it cannot" : "they cannot"} be placed in time.`
      : null,
    data.worded > 0
      ? `${data.worded} ${data.worded === 1 ? "reading is" : "readings are"} written in words, like Absent or Nil, and ${data.worded === 1 ? "is" : "are"} not drawn.`
      : null,
  ].filter(Boolean) as string[];

  return (
    <>
      {data.series.length === 0 ? (
        <div className="flex flex-col items-center gap-4 px-6 py-14 text-center">
          <HugeiconsIcon
            icon={ChartLineData01Icon}
            size={30}
            strokeWidth={1.3}
            className="text-muted-foreground"
          />
          <p className="max-w-sm text-[0.8125rem] leading-relaxed text-muted-foreground">
            A line appears once the same test is on two dated reports. Upload an older
            report next to a newer one and it shows here.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col border-t">
          {data.series.map((s) => (
            <Series key={`${s.measurement}|${s.unit}`} s={s} />
          ))}
        </ul>
      )}

      {notes.length > 0 && (
        <div className="flex flex-col gap-1.5 px-6 py-5">
          {notes.map((n) => (
            <p key={n} className="text-[0.6875rem] leading-relaxed text-muted-foreground">
              {n}
            </p>
          ))}
        </div>
      )}

      <p className="px-6 pb-8 text-[0.6875rem] leading-relaxed text-muted-foreground">
        Each band is the range printed on that report. Parchi draws what the reports
        say and does not say whether a change is good or bad.
      </p>
    </>
  );
}
