import type { Metadata } from "next";
import { UserGroupIcon } from "@hugeicons/core-free-icons";

import { ListPage } from "@/components/list-page";
import { AddPersonButton } from "@/components/upload-button";

export const metadata: Metadata = { title: "People" };

export default function PeoplePage() {
  return (
    <ListPage
      title="People"
      description="A record belongs to the person it describes, not to the account holding it."
      action={<AddPersonButton />}
      icon={UserGroupIcon}
      emptyTitle="No one added yet"
      emptyBody="Add the person whose folder you are organising. Records are never merged automatically, however similar two names look."
      emptyAction={<AddPersonButton />}
    />
  );
}
