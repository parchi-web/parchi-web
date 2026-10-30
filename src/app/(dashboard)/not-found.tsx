import type { Metadata } from "next";
import Link from "next/link";

import { Workspace } from "@/components/workspace";
import { NotFoundMark } from "@/components/not-found-mark";

export const metadata: Metadata = { title: "Not found" };

export default function DashboardNotFound() {
  return (
    <Workspace>
      <header className="flex h-13 shrink-0 items-center border-b px-4">
        <span className="text-[0.8125rem] text-muted-foreground">Not found</span>
      </header>

      <div className="dotted-field flex min-h-0 flex-1 flex-col justify-center overflow-y-auto px-6 py-12 sm:px-12">
        <div className="flex max-w-lg flex-col gap-7">
          <NotFoundMark size="clamp(6rem,14vw,11rem)" />

          <div className="flex flex-col gap-3">
            <h1 className="text-[clamp(1.375rem,2.4vw,1.875rem)] leading-tight font-medium tracking-tight">
              This page is not in the folder.
            </h1>
            <p className="text-[0.875rem] leading-relaxed text-muted-foreground">
              The document may have been deleted, or the link is old. Nothing else you filed
              has moved.
            </p>
          </div>

          <Link
            href="/documents"
            className="self-start bg-ink px-3.5 py-2 text-[0.8125rem] font-medium text-paper transition-opacity hover:opacity-90"
          >
            Back to documents
          </Link>
        </div>
      </div>
    </Workspace>
  );
}
