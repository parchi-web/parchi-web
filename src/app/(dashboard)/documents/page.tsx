import type { Metadata } from "next";
import { File01Icon } from "@hugeicons/core-free-icons";

import { EmptyState } from "@/components/empty-state";
import { PageBody, PageHeader, PageShell } from "@/components/page-shell";
import { UploadButton } from "@/components/upload-button";

export const metadata: Metadata = { title: "Documents" };

export default function DocumentsPage() {
  return (
    <PageShell>
      <PageHeader
        title="Documents"
        description="Every report, prescription and bill, with the original always kept."
        action={<UploadButton />}
      />
      <PageBody className="flex">
        <EmptyState
          icon={File01Icon}
          title="No documents yet"
          description="Photograph the folder you are already carrying. Originals are never altered — corrections live alongside them."
          action={<UploadButton />}
        />
      </PageBody>
    </PageShell>
  );
}
