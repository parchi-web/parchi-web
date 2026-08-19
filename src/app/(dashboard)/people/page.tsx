import type { Metadata } from "next";
import { UserGroupIcon } from "@hugeicons/core-free-icons";

import { EmptyState } from "@/components/empty-state";
import { PageBody, PageHeader, PageShell } from "@/components/page-shell";
import { AddPersonButton } from "@/components/upload-button";

export const metadata: Metadata = { title: "People" };

export default function PeoplePage() {
  return (
    <PageShell>
      <PageHeader
        title="People"
        description="A record belongs to the person it describes, not to the account holding it."
        action={<AddPersonButton />}
      />
      <PageBody className="flex">
        <EmptyState
          icon={UserGroupIcon}
          title="No one added yet"
          description="Add the person whose folder you are organising. Records are never merged automatically, however similar two names look."
          action={<AddPersonButton />}
        />
      </PageBody>
    </PageShell>
  );
}
