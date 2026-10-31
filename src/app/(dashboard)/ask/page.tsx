import type { Metadata } from "next";

import { api } from "@/lib/trpc/server";
import { Workspace } from "@/components/workspace";
import { AskView } from "@/components/ask-view";

export const metadata: Metadata = { title: "Ask Parchi" };

export default async function AskPage() {
  const trpc = await api();
  const [profile, people] = await Promise.all([trpc.profile.me(), trpc.subjects.list()]);
  const subject = people.find((p) => p.subject)?.subject ?? null;

  return (
    <Workspace>
      <AskView subjectId={subject?.id ?? null} name={profile?.display_name ?? null} />
    </Workspace>
  );
}
