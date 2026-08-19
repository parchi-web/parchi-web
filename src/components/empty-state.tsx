import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: IconSvgElement;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex min-h-80 flex-1 flex-col items-center justify-center gap-5 rounded-xl border border-dashed px-8 py-16 text-center">
      <HugeiconsIcon
        icon={icon}
        size={56}
        strokeWidth={1.1}
        className="text-muted-foreground/60"
      />
      <div className="flex max-w-sm flex-col gap-1.5">
        <p className="font-heading text-base font-semibold">{title}</p>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {action}
    </div>
  );
}
