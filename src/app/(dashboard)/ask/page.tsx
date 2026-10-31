import type { Metadata } from "next";

import { api } from "@/lib/trpc/server";
import { Workspace } from "@/components/workspace";
import { AskView } from "@/components/ask-view";

export const metadata: Metadata = { title: "Ask Parchi" };

export default async function AskPage() {
  const trpc = await api();
  const people = await trpc.subjects.list();
  const subject = people.find((p) => p.subject)?.subject ?? null;

  return (
    <Workspace>
      <header className="flex h-13 shrink-0 items-center border-b px-4">
        <span className="text-[0.8125rem] text-muted-foreground">Ask Parchi</span>
      </header>
      <AskView subjectId={subject?.id ?? null} />
    </Workspace>
  );
}
