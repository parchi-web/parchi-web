import type { Metadata } from "next";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  File01Icon,
  UserGroupIcon,
  ChartLineData01Icon,
  ShieldKeyIcon,
} from "@hugeicons/core-free-icons";

import { PageBody, PageHeader, PageShell } from "@/components/page-shell";
import { UploadButton } from "@/components/upload-button";

export const metadata: Metadata = { title: "Overview" };

const stats = [
  { label: "Documents", value: "0", icon: File01Icon },
  { label: "People", value: "0", icon: UserGroupIcon },
  { label: "Tracked analytes", value: "0", icon: ChartLineData01Icon },
  { label: "Anchored values", value: "0", icon: ShieldKeyIcon },
];

export default function DashboardPage() {
  return (
    <PageShell>
      <PageHeader
        title="Overview"
        description="Everything filed so far, and what the record still cannot answer."
        action={<UploadButton />}
      />
      <PageBody className="flex flex-col gap-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map(({ label, value, icon }) => (
            <div
              key={label}
              className="flex flex-col gap-4 rounded-xl border bg-background/40 p-5"
            >
              <HugeiconsIcon
                icon={icon}
                size={28}
                strokeWidth={1.4}
                className="text-muted-foreground"
              />
              <div className="flex flex-col gap-0.5">
                <span className="font-heading text-3xl font-semibold tabular-nums tracking-tight">
                  {value}
                </span>
                <span className="text-sm text-muted-foreground">{label}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="flex gap-4 rounded-xl border bg-muted/30 p-5">
          <HugeiconsIcon
            icon={ShieldKeyIcon}
            size={32}
            strokeWidth={1.3}
            className="mt-0.5 shrink-0 text-muted-foreground"
          />
          <div className="flex flex-col gap-1.5">
            <p className="font-heading text-sm font-semibold">
              Nothing is extracted yet
            </p>
            <p className="max-w-prose text-sm text-muted-foreground">
              The extraction engine ships once it clears the golden-set gate.
              Until then documents are stored and classified, and no value is
              written without a page region it can be traced back to.
            </p>
          </div>
        </div>
      </PageBody>
    </PageShell>
  );
}
