import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  File01Icon,
  UserGroupIcon,
  ChartLineData01Icon,
  ShieldKeyIcon,
  Add01Icon,
} from "@hugeicons/core-free-icons";

import { api } from "@/lib/trpc/server";
import { Workspace } from "@/components/workspace";

export const metadata: Metadata = { title: "Overview" };

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

const tiles = [
  { key: "documents", label: "Records", icon: File01Icon, href: "/documents" },
  { key: "people", label: "People", icon: UserGroupIcon, href: "/people" },
  { key: "analytes", label: "Tracked values", icon: ChartLineData01Icon, href: "/trends" },
  { key: "anchored", label: "Anchored values", icon: ShieldKeyIcon, href: "/documents" },
] as const;

export default async function OverviewPage() {
  const trpc = await api();
  const [profile, counts, documents, subjects] = await Promise.all([
    trpc.profile.me(),
    trpc.documents.counts(),
    trpc.documents.list(),
    trpc.subjects.list(),
  ]);

  if (subjects.length === 0) redirect("/onboarding");

  const name = profile?.display_name ?? "there";

  return (
    <Workspace>
      <header className="flex h-13 shrink-0 items-center border-b px-4">
        <span className="text-[0.8125rem] text-muted-foreground">Overview</span>
      </header>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <div className="flex flex-col gap-2 px-6 py-7">
          <h1 className="text-[1.625rem] leading-none font-medium tracking-tight">
            {greeting()}, {name}
          </h1>
          <p className="max-w-xl text-[0.8125rem] leading-relaxed text-muted-foreground">
            Everything filed so far, and what the record still cannot answer.
          </p>
        </div>

        <div className="grid gap-3 px-6 sm:grid-cols-2 xl:grid-cols-4">
          {tiles.map(({ key, label, icon, href }) => (
            <Link
              key={key}
              href={href}
              className="flex flex-col gap-4 rounded-md border bg-card p-5 transition-colors hover:bg-secondary/50"
            >
              <HugeiconsIcon
                icon={icon}
                size={19}
                strokeWidth={1.5}
                className="text-muted-foreground"
              />
              <div className="flex flex-col gap-1">
                <span className="text-[1.75rem] leading-none font-medium tabular-nums">
                  {counts[key]}
                </span>
                <span className="text-[0.8125rem] text-muted-foreground">
                  {label}
                </span>
              </div>
            </Link>
          ))}
        </div>

        <div className="grid gap-3 px-6 py-6 lg:grid-cols-[1.3fr_1fr]">
          <section className="flex flex-col rounded-md border bg-card">
            <div className="flex items-center justify-between border-b px-5 py-3.5">
              <span className="text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
                Recent activity
              </span>
              <Link
                href="/documents"
                className="text-[0.75rem] text-muted-foreground transition-colors hover:text-foreground"
              >
                All records
              </Link>
            </div>

            {documents.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-14 text-center">
                <HugeiconsIcon
                  icon={File01Icon}
                  size={26}
                  strokeWidth={1.3}
                  className="text-muted-foreground"
                />
                <p className="max-w-xs text-[0.8125rem] leading-relaxed text-muted-foreground">
                  Nothing filed yet. One report is enough to start.
                </p>
                <Link
                  href="/documents?sheet=document-upload"
                  className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3.5 py-2 text-[0.8125rem] text-primary-foreground"
                >
                  <HugeiconsIcon icon={Add01Icon} size={15} strokeWidth={2} />
                  Add a document
                </Link>
              </div>
            ) : (
              <ul className="flex flex-col">
                {documents.slice(0, 6).map((d) => (
                  <li
                    key={d.id}
                    className="flex items-center justify-between gap-4 border-b px-5 py-3.5 last:border-b-0"
                  >
                    <span className="text-[0.8125rem]">
                      {d.input_class ?? "Document"}
                    </span>
                    <span className="text-[0.75rem] text-muted-foreground">
                      {new Date(d.created_at).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                      })}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="flex flex-col rounded-md border bg-card">
            <div className="border-b px-5 py-3.5">
              <span className="text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
                What the record cannot answer
              </span>
            </div>
            <div className="flex flex-1 flex-col gap-3 px-5 py-5">
              <p className="text-[0.8125rem] leading-relaxed text-muted-foreground">
                Once reports are filed, gaps show up here: an analyte with no
                recent result, a claim missing a document.
              </p>
              <p className="text-[0.75rem] leading-relaxed text-muted-foreground">
                Parchi states what is absent. It never estimates a value it does
                not have, and it never says what a result means for a person.
              </p>
            </div>
          </section>
        </div>
      </div>
    </Workspace>
  );
}
