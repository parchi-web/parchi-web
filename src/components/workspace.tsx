"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, SidebarRightIcon } from "@hugeicons/core-free-icons";
import { AnimatePresence, motion } from "motion/react";

import { cn } from "@/lib/utils";
import { useDock } from "@/components/sheets/use-sheet";

export function Workspace({
  children,
  dock,
}: {
  children: React.ReactNode;
  dock?: React.ReactNode;
}) {
  const { isOpen } = useDock();
  const showDock = Boolean(dock) && isOpen;

  return (
    <div className="flex min-h-0 flex-1 gap-2 p-2 pl-0">
      <section className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-md border bg-paper">
        {children}
      </section>

      <AnimatePresence initial={false}>
        {showDock && (
          <motion.aside
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 380, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ type: "spring", stiffness: 420, damping: 40 }}
            className="hidden shrink-0 overflow-hidden lg:block"
          >
            <div className="flex h-full w-[380px] flex-col overflow-hidden rounded-md border bg-paper">
              {dock}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}

export function DockHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  const { close } = useDock();
  return (
    <header className="flex shrink-0 items-start justify-between gap-3 border-b px-5 py-4">
      <div className="flex flex-col gap-0.5">
        <h2 className="text-[0.9375rem] font-medium tracking-tight">{title}</h2>
        {subtitle && (
          <p className="text-[0.75rem] text-muted-foreground">{subtitle}</p>
        )}
      </div>
      <button
        type="button"
        onClick={close}
        aria-label="Close panel"
        className="mt-0.5 text-muted-foreground transition-colors hover:text-foreground"
      >
        <HugeiconsIcon icon={Cancel01Icon} size={17} strokeWidth={1.7} />
      </button>
    </header>
  );
}

export function DockToggle({ className }: { className?: string }) {
  const { isOpen, toggle } = useDock();
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isOpen ? "Hide source panel" : "Show source panel"}
      className={cn(
        "hidden rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground lg:inline-flex",
        isOpen && "text-foreground",
        className,
      )}
    >
      <HugeiconsIcon icon={SidebarRightIcon} size={17} strokeWidth={1.6} />
    </button>
  );
}
