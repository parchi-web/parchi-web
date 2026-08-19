type MarkProps = { size?: number; className?: string };

export function Mark({ size = 24, className }: MarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M0 8h16v16H0V8Zm24 0a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z"
      />
    </svg>
  );
}

export function MarkLockup({ size = 26 }: { size?: number }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-[5px] bg-ink"
      style={{ width: size, height: size }}
    >
      <Mark size={Math.round(size * 0.62)} className="text-marker" />
    </span>
  );
}
