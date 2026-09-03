import type { Metadata } from "next";

import { api } from "@/lib/trpc/server";
import { Workspace } from "@/components/workspace";
import { CoverageView } from "@/components/coverage-view";

export const metadata: Metadata = { title: "Overview" };

export default async function OverviewPage() {
  const trpc = await api();
  const [profile, people] = await Promise.all([trpc.profile.me(), trpc.subjects.list()]);

  const name = profile?.display_name ?? "there";
  const subject = people.find((p) => p.subject)?.subject ?? null;

  return (
    <Workspace>
      <header className="flex h-13 shrink-0 items-center border-b px-4">
        <span className="text-[0.8125rem] text-muted-foreground">Overview</span>
      </header>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <div className="flex flex-col gap-2 px-6 py-7">
          <h1 className="text-[1.625rem] leading-none font-medium tracking-tight">
            The documents Parchi holds
            {subject?.fullName ? ` for ${subject.fullName}` : ""}
          </h1>
          <p className="max-w-xl text-[0.8125rem] leading-relaxed text-muted-foreground">
            {name}, this is what has been filed and what is missing from it. It is a
            statement about paper, not about health.
          </p>
        </div>

        <CoverageView subjectId={subject?.id ?? null} />
      </div>
    </Workspace>
  );
}
