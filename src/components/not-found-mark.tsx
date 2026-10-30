export function NotFoundMark({ size = "clamp(7rem,22vw,15rem)" }: { size?: string }) {
  return (
    <span
      className="relative mb-[0.22em] inline-block self-start leading-[0.8]"
      style={{ fontSize: size }}
    >
      <span className="relative block font-medium tracking-[-0.06em] tabular-nums">404</span>
      <svg
        aria-hidden
        viewBox="0 0 300 40"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-[-0.04em] -bottom-[0.2em] h-[0.24em] w-[calc(100%+0.08em)] overflow-visible"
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
        <path
          d="M22 33 C 80 25, 140 36, 200 28 S 262 26, 284 30"
          fill="none"
          className="stroke-marker"
          strokeWidth={6}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </span>
  );
}
