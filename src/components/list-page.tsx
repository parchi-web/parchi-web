"use client";

import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";

import { DockHeader, DockToggle, Workspace } from "@/components/workspace";
import { SourcePanel } from "@/components/source-panel";

export function ListPage({
  title,
  description,
  action,
  icon,
  emptyTitle,
  emptyBody,
  emptyAction,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
  icon: IconSvgElement;
  emptyTitle: string;
  emptyBody: string;
  emptyAction?: React.ReactNode;
}) {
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
        <span className="text-[0.8125rem] text-muted-foreground">{title}</span>
        <DockToggle />
      </header>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <div className="flex flex-wrap items-start justify-between gap-4 px-6 py-6">
          <div className="flex flex-col gap-2">
            <h1 className="text-[1.625rem] leading-none font-medium tracking-tight">
              {title}
            </h1>
            <p className="max-w-xl text-[0.8125rem] leading-relaxed text-muted-foreground">
              {description}
            </p>
          </div>
          {action}
        </div>

        <div className="flex flex-1 flex-col items-center justify-center gap-5 px-6 pb-10 text-center">
          <HugeiconsIcon
            icon={icon}
            size={30}
            strokeWidth={1.3}
            className="text-muted-foreground"
          />
          <div className="flex max-w-sm flex-col gap-1.5">
            <p className="text-[0.9375rem] font-medium">{emptyTitle}</p>
            <p className="text-[0.8125rem] leading-relaxed text-muted-foreground">
              {emptyBody}
            </p>
          </div>
          {emptyAction}
        </div>
      </div>
    </Workspace>
  );
}
