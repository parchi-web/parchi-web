import type { Metadata } from "next";
import { File01Icon } from "@hugeicons/core-free-icons";

import { ListPage } from "@/components/list-page";
import { UploadButton } from "@/components/upload-button";

export const metadata: Metadata = { title: "Documents" };

export default function DocumentsPage() {
  return (
    <ListPage
      title="Documents"
      description="Every report, prescription and bill. The original is stored untouched and every correction sits alongside it."
      action={<UploadButton />}
      icon={File01Icon}
      emptyTitle="No documents yet"
      emptyBody="Photograph the folder you are already carrying. Handwriting is filed and classified, never guessed at."
      emptyAction={<UploadButton />}
    />
  );
}
