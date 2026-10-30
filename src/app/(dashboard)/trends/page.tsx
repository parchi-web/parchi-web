import type { Metadata } from "next";

import { api } from "@/lib/trpc/server";
import { Workspace } from "@/components/workspace";
import { TrendsView } from "@/components/trends-view";

export const metadata: Metadata = { title: "Trends" };

export default async function TrendsPage() {
  const trpc = await api();
  const people = await trpc.subjects.list();
  const subject = people.find((p) => p.subject)?.subject ?? null;

  return (
    <Workspace>
      <header className="flex h-13 shrink-0 items-center border-b px-4">
        <span className="text-[0.8125rem] text-muted-foreground">Trends</span>
      </header>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <div className="flex flex-col gap-2 px-6 py-7">
          <h1 className="text-[1.625rem] leading-none font-medium tracking-tight">
            How each test moved
            {subject?.fullName ? ` for ${subject.fullName}` : ""}
          </h1>
          <p className="max-w-xl text-[0.8125rem] leading-relaxed text-muted-foreground">
            The same test across reports, in date order. A line only joins readings in
            the same unit, and every point opens the page it was read from.
          </p>
        </div>

        <TrendsView subjectId={subject?.id ?? null} />
      </div>
    </Workspace>
  );
}
