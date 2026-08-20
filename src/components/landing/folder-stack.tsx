const SHEETS = [
  { w: 96, tint: "bg-ink/[0.04]", tab: null },
  { w: 92, tint: "bg-ink/[0.05]", tab: null },
  { w: 99, tint: "bg-paper", tab: "2019" },
  { w: 94, tint: "bg-ink/[0.04]", tab: null },
  { w: 97, tint: "bg-paper", tab: null },
  { w: 90, tint: "bg-ink/[0.06]", tab: "2021" },
  { w: 98, tint: "bg-paper", tab: null },
  { w: 93, tint: "bg-ink/[0.04]", tab: null },
  { w: 96, tint: "bg-paper", tab: "2023" },
  { w: 91, tint: "bg-ink/[0.05]", tab: null },
  { w: 99, tint: "bg-paper", tab: null },
  { w: 95, tint: "bg-ink/[0.04]", tab: "2025" },
  { w: 97, tint: "bg-paper", tab: null },
  { w: 92, tint: "bg-ink/[0.05]", tab: null },
];

export function FolderStack() {
  return (
    <div className="relative w-full select-none">
      <div className="flex flex-col gap-[3px]">
        {SHEETS.map((s, i) => (
          <div key={i} className="relative flex items-center">
            <div
              className={`h-[7px] border border-ink/12 ${s.tint}`}
              style={{ width: `${s.w}%`, marginLeft: `${(100 - s.w) / 2}%` }}
            />
            {s.tab && (
              <span className="absolute -right-1 flex items-center gap-1.5">
                <span className="h-[7px] w-6 border border-ink/12 bg-marker" />
                <span className="text-[0.5625rem] tracking-[0.12em] text-pencil tabular-nums">
                  {s.tab}
                </span>
              </span>
            )}
          </div>
        ))}
      </div>

      <div className="relative mt-5 border border-ink/12 bg-paper p-4 shadow-[6px_6px_0_rgba(22,19,31,0.06)]">
        <div className="flex items-baseline justify-between">
          <span className="text-[0.5625rem] font-semibold tracking-[0.14em] uppercase">
            Sunrise Pathology
          </span>
          <span className="text-[0.5625rem] text-pencil">SPL/26/004182</span>
        </div>
        <div className="mt-1.5 h-px w-full bg-ink/25" />

        <div className="mt-3 flex items-center justify-between bg-marker px-2 py-1.5">
          <span className="text-[0.75rem]">Haemoglobin</span>
          <span className="flex items-baseline gap-2">
            <span className="text-[0.75rem] font-semibold text-flag">9.2</span>
            <span className="text-[0.5625rem] text-ink/50">13.0 - 17.0</span>
          </span>
        </div>

        <div className="mt-2 flex flex-col gap-1.5">
          {[68, 54, 61].map((w, i) => (
            <div key={i} className="flex items-center justify-between gap-4">
              <span className="h-[5px] rounded-full bg-ink/10" style={{ width: `${w}%` }} />
              <span className="h-[5px] w-8 rounded-full bg-ink/10" />
            </div>
          ))}
        </div>

        <p className="mt-3 text-[0.5rem] tracking-[0.12em] text-pencil uppercase">
          Electronically generated · page 2 of 4
        </p>
      </div>

      <div className="absolute -right-2 -bottom-6 border-2 border-ink bg-paper px-3 py-2 shadow-[5px_5px_0_var(--ink)]">
        <p className="flex items-baseline gap-1.5">
          <span className="text-[1.25rem] leading-none font-bold tracking-tight">
            9.2
          </span>
          <span className="text-[0.625rem] text-pencil">g/dL</span>
        </p>
        <p className="mt-0.5 text-[0.5625rem] text-graphite">read from page 2</p>
      </div>
    </div>
  );
}
