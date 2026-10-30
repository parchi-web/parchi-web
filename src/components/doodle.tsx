import { cn } from "@/lib/utils";

export function DoodleLine({ className, double = true }: { className?: string; double?: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 300 40"
      preserveAspectRatio="none"
      className={cn("pointer-events-none overflow-visible", className)}
    >
      <path
        d="M4 24 C 48 14, 92 30, 138 20 S 226 12, 296 18"
        fill="none"
        className="stroke-marker"
        strokeWidth={9}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      {double && (
        <path
          d="M22 33 C 80 25, 140 36, 200 28 S 262 26, 284 30"
          fill="none"
          className="stroke-marker"
          strokeWidth={6}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      )}
    </svg>
  );
}

export function Doodle({
  children,
  className,
  double = false,
}: {
  children: React.ReactNode;
  className?: string;
  double?: boolean;
}) {
  return (
    <span className={cn("relative inline-block whitespace-nowrap", className)}>
      <span className="relative">{children}</span>
      <DoodleLine
        double={double}
        className="absolute inset-x-[-0.06em] -bottom-[0.18em] h-[0.3em] w-[calc(100%+0.12em)]"
      />
    </span>
  );
}
