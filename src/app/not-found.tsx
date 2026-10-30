import type { Metadata } from "next";
import Link from "next/link";

import { MarkLockup } from "@/components/icons";
import { NotFoundMark } from "@/components/not-found-mark";

export const metadata: Metadata = { title: "Not found" };

const INDEX = [
  { href: "/dashboard", label: "Overview", note: "what the folder holds" },
  { href: "/documents", label: "Documents", note: "every report, prescription and bill" },
  { href: "/trends", label: "Trends", note: "each test across reports" },
  { href: "/ask", label: "Ask Parchi", note: "questions answered from the pages" },
  { href: "/people", label: "Family", note: "whose records these are" },
];

export default function NotFound() {
  return (
    <main className="dotted-field flex min-h-dvh flex-col bg-paper">
      <header className="flex items-center justify-between px-5 py-5 sm:px-10">
        <Link href="/" aria-label="Parchi home" className="flex items-center gap-2">
          <MarkLockup size={26} />
          <span className="text-[0.9375rem] font-medium">parchi</span>
        </Link>
        <span className="text-[0.75rem] text-muted-foreground">Page not found</span>
      </header>

      <div className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-14 px-5 pb-16 sm:px-10 lg:grid-cols-[1.15fr_1fr] lg:gap-20">
        <section className="flex flex-col gap-7">
          <NotFoundMark />

          <div className="flex max-w-md flex-col gap-3">
            <h1 className="text-[clamp(1.5rem,3vw,2.125rem)] leading-tight font-medium tracking-tight">
              This page is not in the folder.
            </h1>
            <p className="text-[0.875rem] leading-relaxed text-muted-foreground">
              The link may be old, or the page was moved or removed. Nothing you filed has
              gone anywhere. Pick up from the index.
            </p>
          </div>
        </section>

        <nav aria-label="Folder index" className="flex flex-col">
          <div className="flex items-baseline justify-between border-b border-ink pb-2">
            <span className="text-[0.6875rem] tracking-[0.14em] uppercase">Index</span>
            <span className="text-[0.6875rem] text-muted-foreground">page</span>
          </div>
          <ol className="flex flex-col">
            {INDEX.map((item, i) => (
              <li key={item.href} className="border-b border-ink/10">
                <Link
                  href={item.href}
                  className="group flex items-baseline gap-3 py-3.5 transition-colors"
                >
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-[1.0625rem] font-medium underline-offset-4 group-hover:underline">
                      {item.label}
                    </span>
                    <span className="truncate text-[0.75rem] text-muted-foreground">
                      {item.note}
                    </span>
                  </span>
                  <span
                    aria-hidden
                    className="mb-1 min-w-6 flex-1 self-end border-b border-dotted border-ink/30"
                  />
                  <span className="text-[0.8125rem] text-muted-foreground tabular-nums transition-colors group-hover:text-foreground">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
          <Link
            href="/"
            className="mt-5 self-start text-[0.75rem] text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            Back to the front page
          </Link>
        </nav>
      </div>
    </main>
  );
}
