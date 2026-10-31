import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";

import { api } from "@/lib/trpc/server";
import { Workspace } from "@/components/workspace";
import { SplitViewer } from "@/components/split-viewer";

export const metadata: Metadata = { title: "Record" };

const CLASS_LABEL: Record<string, string> = {
  native_text: "Digital PDF",
  scan: "Scan",
  photo: "Photo",
};

export default async function DocumentPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ focus?: string }>;
}) {
  const { id } = await params;
  const { focus } = await searchParams;
  const trpc = await api();
  const documents = await trpc.documents.list();
  const doc = documents.find((d) => d.id === id);

  if (!doc) notFound();

  return (
    <Workspace>
      <header className="flex h-13 shrink-0 items-center gap-2 border-b px-4">
        <Link
          href="/documents"
          className="-ml-1.5 inline-flex items-center gap-1.5 rounded-sm px-1.5 py-1 text-[0.8125rem] text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          <HugeiconsIcon icon={ArrowLeft01Icon} size={15} strokeWidth={1.8} />
          Documents
        </Link>
        <span className="text-[0.8125rem] text-muted-foreground/50">/</span>
        <span className="text-[0.8125rem]">
          {doc.input_class ? (CLASS_LABEL[doc.input_class] ?? "Record") : "Record"}
          {doc.page_count
            ? ` · ${doc.page_count} ${doc.page_count === 1 ? "page" : "pages"}`
            : ""}
        </span>
      </header>
      <SplitViewer documentId={doc.id} status={doc.status} focus={focus ?? null} />
    </Workspace>
  );
}
