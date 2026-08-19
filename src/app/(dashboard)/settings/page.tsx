import type { Metadata } from "next";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ShieldKeyIcon,
  Download04Icon,
  Delete02Icon,
} from "@hugeicons/core-free-icons";

import { PageBody, PageHeader, PageShell } from "@/components/page-shell";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Settings" };

const controls = [
  {
    icon: Download04Icon,
    title: "Export everything",
    body: "Originals plus structured JSON, in an open format, without asking anyone. A promise is worth what it costs to walk away from.",
    action: "Export",
  },
  {
    icon: Delete02Icon,
    title: "Delete a record",
    body: "Deletion is designed to destroy the record's key, so backups keep only ciphertext. Not built yet — the backup-restore test will be published before this is claimed in the present tense.",
    action: "Delete",
  },
  {
    icon: ShieldKeyIcon,
    title: "Access log",
    body: "Who opened what, and when. Readable by the person the record describes, always.",
    action: "View log",
  },
];

export default function SettingsPage() {
  return (
    <PageShell>
      <PageHeader
        title="Settings"
        description="Control over the record, and the mechanisms behind each promise."
      />
      <PageBody className="flex flex-col gap-4">
        {controls.map(({ icon, title, body, action }) => (
          <div
            key={title}
            className="flex flex-wrap items-start gap-5 rounded-xl border bg-background/40 p-5"
          >
            <HugeiconsIcon
              icon={icon}
              size={32}
              strokeWidth={1.3}
              className="mt-0.5 shrink-0 text-muted-foreground"
            />
            <div className="flex min-w-56 flex-1 flex-col gap-1.5">
              <p className="font-heading text-sm font-semibold">{title}</p>
              <p className="max-w-prose text-sm text-muted-foreground">
                {body}
              </p>
            </div>
            <Button variant="outline" disabled>
              {action}
            </Button>
          </div>
        ))}
      </PageBody>
    </PageShell>
  );
}
