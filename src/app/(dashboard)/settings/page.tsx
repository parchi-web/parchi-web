"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import {
  Download04Icon,
  Delete02Icon,
  ShieldKeyIcon,
} from "@hugeicons/core-free-icons";

import { Button } from "@/components/ui/button";
import { DockHeader, DockToggle, Workspace } from "@/components/workspace";
import { SourcePanel } from "@/components/source-panel";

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
    body: "Designed so deleting destroys the record's key, leaving backups holding only ciphertext. Not built yet — the backup-restore test will be published before this is claimed in the present tense.",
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
    <Workspace
      dock={
        <>
          <DockHeader title="Source" subtitle="Nothing cited yet" />
          <SourcePanel />
        </>
      }
    >
      <header className="flex h-13 shrink-0 items-center justify-between gap-3 border-b px-4">
        <span className="text-[0.8125rem] text-muted-foreground">Settings</span>
        <DockToggle />
      </header>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <div className="flex flex-col gap-2 px-6 py-6">
          <h1 className="text-[1.625rem] leading-none font-medium tracking-tight">
            Settings
          </h1>
          <p className="max-w-xl text-[0.8125rem] leading-relaxed text-muted-foreground">
            Control over the record, and the mechanism behind each promise rather
            than the promise on its own.
          </p>
        </div>

        <div className="flex flex-col px-6 pb-8">
          <div className="rounded-xl border bg-card">
            {controls.map(({ icon, title, body, action }, i) => (
              <div
                key={title}
                className={`flex flex-wrap items-start gap-4 p-5 ${i > 0 ? "border-t" : ""}`}
              >
                <HugeiconsIcon
                  icon={icon}
                  size={18}
                  strokeWidth={1.5}
                  className="mt-0.5 shrink-0 text-muted-foreground"
                />
                <div className="flex min-w-56 flex-1 flex-col gap-1.5">
                  <p className="text-[0.875rem] font-medium">{title}</p>
                  <p className="max-w-prose text-[0.8125rem] leading-relaxed text-muted-foreground">
                    {body}
                  </p>
                </div>
                <Button variant="outline" size="sm" disabled>
                  {action}
                </Button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Workspace>
  );
}
