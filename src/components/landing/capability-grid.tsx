import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import {
  Search01Icon,
  ShieldKeyIcon,
  PenTool01Icon,
  EyeIcon,
  InvoiceIcon,
} from "@hugeicons/core-free-icons";

import { cn } from "@/lib/utils";

function Chip({ icon, dark }: { icon: IconSvgElement; dark?: boolean }) {
  return (
    <span
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-xl",
        dark ? "bg-paper/10 text-paper" : "bg-ink/[0.06] text-ink",
      )}
    >
      <HugeiconsIcon icon={icon} size={18} strokeWidth={1.6} />
    </span>
  );
}

function Card({
  title,
  body,
  icon,
  dark,
  wide,
  children,
}: {
  title: string;
  body: string;
  icon: IconSvgElement;
  dark?: boolean;
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <article
      className={cn(
        "flex flex-col gap-4 rounded-3xl p-6 sm:p-7",
        dark ? "bg-ink text-paper" : "bg-paper",
        wide && "md:col-span-2",
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <h3 className="text-[1.125rem] leading-tight font-semibold tracking-tight">
          {title}
        </h3>
        <Chip icon={icon} dark={dark} />
      </div>
      <p
        className={cn(
          "max-w-sm text-[0.8125rem] leading-relaxed",
          dark ? "text-paper/55" : "text-graphite",
        )}
      >
        {body}
      </p>
      <div className="mt-auto pt-2">{children}</div>
    </article>
  );
}

function Bubble({
  children,
  side = "left",
  dark,
}: {
  children: React.ReactNode;
  side?: "left" | "right";
  dark?: boolean;
}) {
  return (
    <div className={cn("flex", side === "right" && "justify-end")}>
      <span
        className={cn(
          "max-w-[92%] rounded-2xl px-3.5 py-2 text-[0.8125rem] leading-snug",
          side === "right"
            ? "bg-marker text-ink"
            : dark
              ? "bg-paper/10 text-paper/85"
              : "bg-ink/[0.05] text-graphite",
        )}
      >
        {children}
      </span>
    </div>
  );
}

export function CapabilityGrid() {
  return (
    <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
      <Card
        title="ask it in plain words"
        body="No folders to name, no tags to keep. Ask the way you would ask a person who had read every page."
        icon={Search01Icon}
      >
        <div className="flex flex-col gap-2">
          <Bubble side="right">what was her haemoglobin last winter</Bubble>
          <Bubble>
            9.2 g/dL on 14 March. Below the range printed on that report.
          </Bubble>
        </div>
      </Card>

      <Card
        title="every value points at paper"
        body="Tap any number and the page opens at the row it came from, cropped to the ink that was read."
        icon={ShieldKeyIcon}
        dark
      >
        <div className="flex flex-col gap-2 rounded-2xl bg-paper/[0.06] p-3">
          <div className="flex items-center justify-between rounded-lg bg-marker px-3 py-2 text-ink">
            <span className="text-[0.8125rem]">Haemoglobin</span>
            <span className="text-[0.8125rem] font-semibold text-flag">9.2</span>
          </div>
          <p className="px-1 text-[0.6875rem] text-paper/45">
            CBC report · 14 Mar 2026 · page 2, row 3
          </p>
        </div>
      </Card>

      <Card
        title="handwriting is filed, never guessed"
        body="A scribbled prescription is stored, classified and searchable, but Parchi will not pretend to read it."
        icon={PenTool01Icon}
      >
        <div className="flex flex-col gap-2 rounded-2xl border border-ink/10 p-3">
          <div className="flex items-center justify-between">
            <span className="text-[0.8125rem]">Prescription, 22 Jan</span>
            <span className="rounded-md border border-ink/20 px-1.5 py-0.5 text-[0.5625rem] tracking-[0.1em] text-pencil uppercase">
              Not read
            </span>
          </div>
          <div className="flex flex-col gap-1.5 opacity-40">
            {[74, 58, 66].map((w, i) => (
              <span
                key={i}
                className="h-[5px] rounded-full bg-ink/25"
                style={{ width: `${w}%` }}
              />
            ))}
          </div>
        </div>
      </Card>

      <Card
        title="you can see who looked"
        body="Every open is written to a log the person the record describes can read. Access expires on its own."
        icon={EyeIcon}
      >
        <ul className="flex flex-col divide-y divide-ink/10 rounded-2xl border border-ink/10">
          {[
            ["you", "18 Aug · Pune"],
            ["dr. menon", "17 Aug · link expired"],
          ].map(([who, when]) => (
            <li
              key={who}
              className="flex items-center justify-between px-3 py-2.5 text-[0.75rem]"
            >
              <span>{who}</span>
              <span className="text-pencil">{when}</span>
            </li>
          ))}
        </ul>
      </Card>

      <Card
        title="the claim, already assembled"
        body="Bills, reports and the discharge summary bundled together, with the missing piece named before you submit."
        icon={InvoiceIcon}
        wide
      >
        <div className="grid gap-2 sm:grid-cols-2">
          <ul className="flex flex-col gap-1.5">
            {["Hospital invoice", "Diagnostic reports", "Prescriptions"].map((t) => (
              <li
                key={t}
                className="flex items-center gap-2 rounded-lg bg-ink/[0.04] px-3 py-2 text-[0.75rem]"
              >
                <span className="size-1.5 rounded-full bg-marker" />
                {t}
              </li>
            ))}
          </ul>
          <ul className="flex flex-col gap-1.5">
            <li className="flex items-center gap-2 rounded-lg bg-ink/[0.04] px-3 py-2 text-[0.75rem]">
              <span className="size-1.5 rounded-full bg-marker" />
              Payment receipts
            </li>
            <li className="flex items-center gap-2 rounded-lg border border-flag/30 bg-flag/[0.07] px-3 py-2 text-[0.75rem] text-flag">
              <span className="size-1.5 rounded-full bg-flag" />
              Admission summary missing
            </li>
          </ul>
        </div>
      </Card>
    </div>
  );
}
