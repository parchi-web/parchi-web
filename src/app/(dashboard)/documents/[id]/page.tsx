import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { api } from "@/lib/trpc/server";
import { Workspace } from "@/components/workspace";
import { SplitViewer } from "@/components/split-viewer";

export const metadata: Metadata = { title: "Record" };

export default async function DocumentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const trpc = await api();
  const documents = await trpc.documents.list();
  const doc = documents.find((d) => d.id === id);

  if (!doc) notFound();

  return (
    <Workspace>
      <header className="flex h-13 shrink-0 items-center gap-2 border-b px-4">
        <span className="text-[0.8125rem] text-muted-foreground">Documents</span>
        <span className="text-[0.8125rem] text-muted-foreground/50">/</span>
        <span className="text-[0.8125rem]">{doc.input_class ?? "Record"}</span>
      </header>
      <SplitViewer status={doc.status} />
    </Workspace>
  );
}
