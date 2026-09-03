"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import { PrinterIcon } from "@hugeicons/core-free-icons";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center gap-1.5 bg-primary px-3 py-1.5 text-[0.8125rem] text-primary-foreground"
    >
      <HugeiconsIcon icon={PrinterIcon} size={14} strokeWidth={1.8} />
      Print
    </button>
  );
}
