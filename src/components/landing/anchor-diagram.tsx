const ROWS = [
  { label: "Haemoglobin", value: "9.2", hot: true },
  { label: "RBC count", value: "4.1" },
  { label: "WBC count", value: "7,200" },
  { label: "Platelets", value: "2.41" },
  { label: "MCV", value: "78.4" },
];

function Step({
  n,
  label,
  className,
}: {
  n: string;
  label: string;
  className?: string;
}) {
  return (
    <div className={`absolute flex items-center gap-2 ${className}`}>
      <span className="size-2 rounded-full bg-marker shadow-[0_0_0_4px_rgba(205,245,37,0.18)]" />
      <span className="text-[0.625rem] tracking-[0.16em] whitespace-nowrap text-paper/70 uppercase">
        {n} {label}
      </span>
    </div>
  );
}

export function AnchorDiagram() {
  return (
    <div className="relative aspect-[4/3] w-full [perspective:1400px]">
      <svg
        aria-hidden
        viewBox="0 0 400 300"
        className="absolute inset-0 h-full w-full"
      >
        <path
          d="M40 262 L40 196 L150 150 L40 30"
          fill="none"
          stroke="var(--marker)"
          strokeWidth="1"
          strokeDasharray="3 4"
          opacity="0.75"
        />
      </svg>

      <div
        className="absolute top-[8%] right-0 bottom-[12%] left-[38%] rounded-sm border border-paper/15 bg-paper/[0.04] p-5 backdrop-blur-[2px]"
        style={{ transform: "rotateX(16deg) rotateY(-18deg) rotateZ(4deg)" }}
      >
        <div className="flex items-baseline justify-between">
          <span className="text-[0.625rem] tracking-[0.14em] text-paper/50 uppercase">
            Sunrise Pathology
          </span>
          <span className="text-[0.625rem] text-paper/30">14 MAR 2026</span>
        </div>
        <div className="mt-2 h-px w-full bg-paper/15" />

        <div className="mt-3 flex flex-col gap-1.5">
          {ROWS.map((r) => (
            <div
              key={r.label}
              className={
                r.hot
                  ? "flex items-center justify-between rounded-[2px] bg-marker px-2 py-1 text-ink"
                  : "flex items-center justify-between px-2 py-1 text-paper/35"
              }
            >
              <span className="text-[0.6875rem]">{r.label}</span>
              <span className={r.hot ? "text-[0.6875rem] font-semibold" : "text-[0.6875rem]"}>
                {r.value}
              </span>
            </div>
          ))}
        </div>

        <p className="mt-3 text-[0.5625rem] tracking-[0.14em] text-paper/25 uppercase">
          Page 2 of 4
        </p>
      </div>

      <Step n="01" label="Detect the ink" className="bottom-[4%] left-0" />
      <Step n="02" label="Read the row" className="bottom-[26%] left-0" />
      <Step n="03" label="Anchor or discard" className="top-[2%] left-0" />
    </div>
  );
}
