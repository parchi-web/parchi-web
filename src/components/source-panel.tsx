import { HugeiconsIcon } from "@hugeicons/react";
import { ShieldKeyIcon } from "@hugeicons/core-free-icons";

export function SourcePanel() {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-5">
      <div className="flex flex-col items-center justify-center gap-4 rounded-xl border border-dashed px-5 py-10 text-center">
        <HugeiconsIcon
          icon={ShieldKeyIcon}
          size={26}
          strokeWidth={1.3}
          className="text-muted-foreground"
        />
        <div className="flex flex-col gap-1.5">
          <p className="text-[0.8125rem] font-medium">No citation open</p>
          <p className="text-[0.75rem] leading-relaxed text-muted-foreground">
            Ask something, then tap any value in the answer. The page it was read
            from opens here, cropped to the exact row.
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <span className="text-[0.6875rem] tracking-[0.09em] text-muted-foreground uppercase">
          How citation works
        </span>
        <ol className="flex flex-col gap-2.5">
          {[
            "A detector marks where ink sits on the page.",
            "A reader proposes what the text says.",
            "A value is kept only if its characters match a detected token inside that region.",
            "Anything unmatched is thrown away rather than shown.",
          ].map((step, i) => (
            <li key={step} className="flex gap-3">
              <span className="mt-px text-[0.6875rem] tabular-nums text-muted-foreground">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="text-[0.75rem] leading-relaxed text-muted-foreground">
                {step}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
