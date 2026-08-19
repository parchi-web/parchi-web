export function HandArrow() {
  return (
    <svg className="hand" viewBox="0 0 90 78" aria-hidden="true">
      <path
        className="draw-tether"
        d="M82 70c-14 2-29-1-42-8-11-6-20-15-24-27-1-4-2-9-1-14"
      />
      <path className="draw-node" d="M8 26 15 8M15 8l12 12" />
    </svg>
  );
}

export function PaperField() {
  const scatter: { kind: DocKind; className: string }[] = [
    { kind: "discharge", className: "scrap scrap--a" },
    { kind: "bill", className: "scrap scrap--b" },
    { kind: "prescription", className: "scrap scrap--c" },
    { kind: "insurance", className: "scrap scrap--d" },
    { kind: "lab", className: "scrap scrap--e" },
    { kind: "scan", className: "scrap scrap--f" },
  ];

  return (
    <div className="spill" aria-hidden="true">
      {scatter.map((s) => (
        <div className={s.className} key={s.className}>
          <DocArt kind={s.kind} />
        </div>
      ))}
    </div>
  );
}

const PAPER = { width: 150, height: 190 };

function Sheet({ children }: { children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 150 190" aria-hidden="true">
      <rect className="s-paper" width={PAPER.width} height={PAPER.height} rx="3" />
      {children}
    </svg>
  );
}

export type DocKind =
  | "lab"
  | "prescription"
  | "discharge"
  | "bill"
  | "scan"
  | "insurance";

export function DocArt({ kind }: { kind: DocKind }) {
  if (kind === "lab") {
    return (
      <Sheet>
        <line className="s-rule-heavy" x1="16" y1="30" x2="134" y2="30" />
        <rect className="s-fill" x="16" y="14" width="52" height="7" rx="3.5" />
        <line className="s-rule" x1="16" y1="46" x2="134" y2="46" />
        {[60, 78, 96, 114, 132, 150].map((y, i) => (
          <g key={y}>
            <rect
              className="s-fill"
              x="16"
              y={y - 4}
              width={[54, 40, 60, 46, 52, 38][i]}
              height="7"
              rx="3.5"
            />
            {i === 2 ? (
              <>
                <path
                  className="s-marker"
                  d="M93 88c14-1 28-1 42 0 1 4 1 9 0 13-14 1-28 1-42 0-1-4-1-9 0-13z"
                />
                <text className="s-flag s-mono" x="100" y={y + 3} fontSize="8.5">
                  9.2
                </text>
              </>
            ) : (
              <rect className="s-fill" x="106" y={y - 4} width="28" height="7" rx="3.5" />
            )}
          </g>
        ))}
        <line className="s-rule" x1="16" y1="166" x2="134" y2="166" />
      </Sheet>
    );
  }

  if (kind === "prescription") {
    return (
      <Sheet>
        <rect className="s-fill" x="16" y="14" width="46" height="7" rx="3.5" />
        <line className="s-rule" x1="16" y1="32" x2="134" y2="32" />
        <text className="s-ink" x="16" y="66" fontSize="30" fontWeight="500">
          R
        </text>
        <path className="s-crop-static" d="M31 58l12 12" />
        {[74, 92, 110].map((y, i) => (
          <path
            key={y}
            className="s-scrawl"
            d={`M44 ${y}c6-7 9 5 15-2s7 6 13 0 9 5 14-2 8 4 ${
              [14, 22, 10][i]
            } -1`}
          />
        ))}
        <path
          className="s-scrawl"
          d="M78 150c9-12 14 7 21-4s9 8 17-2"
        />
        <line className="s-rule" x1="78" y1="160" x2="134" y2="160" />
      </Sheet>
    );
  }

  if (kind === "discharge") {
    return (
      <Sheet>
        <rect className="s-ink" x="16" y="14" width="34" height="20" rx="2" opacity="0.9" />
        <rect className="s-fill" x="58" y="18" width="52" height="6" rx="3" />
        <rect className="s-fill" x="58" y="28" width="34" height="5" rx="2.5" />
        <line className="s-rule-heavy" x1="16" y1="46" x2="134" y2="46" />
        {[60, 70, 80, 90, 104, 114, 124, 134, 148, 158].map((y, i) => (
          <rect
            key={y}
            className="s-fill"
            x="16"
            y={y - 3}
            width={[118, 110, 118, 74, 118, 104, 118, 88, 112, 62][i]}
            height="5"
            rx="2.5"
          />
        ))}
      </Sheet>
    );
  }

  if (kind === "bill") {
    return (
      <Sheet>
        <rect className="s-fill" x="16" y="14" width="40" height="7" rx="3.5" />
        <line className="s-rule" x1="16" y1="34" x2="134" y2="34" />
        {[50, 68, 86, 104, 122].map((y, i) => (
          <g key={y}>
            <rect
              className="s-fill"
              x="16"
              y={y - 4}
              width={[48, 62, 40, 56, 44][i]}
              height="6"
              rx="3"
            />
            <rect
              className="s-fill"
              x={134 - [26, 20, 30, 22, 28][i]!}
              y={y - 4}
              width={[26, 20, 30, 22, 28][i]}
              height="6"
              rx="3"
            />
          </g>
        ))}
        <line className="s-rule" x1="82" y1="140" x2="134" y2="140" />
        <line className="s-rule" x1="82" y1="144" x2="134" y2="144" />
        <text className="s-ink s-mono" x="134" y="162" fontSize="11" textAnchor="end">
          ₹ 4,180
        </text>
      </Sheet>
    );
  }

  if (kind === "scan") {
    return (
      <Sheet>
        <rect className="s-fill" x="16" y="14" width="44" height="6" rx="3" />
        <rect className="s-film" x="16" y="30" width="118" height="126" rx="2" />
        <g className="s-film-mark">
          <ellipse cx="75" cy="92" rx="34" ry="44" />
          <path d="M52 74c14 8 32 8 46 0M52 110c14-8 32-8 46 0" />
          <line x1="75" y1="48" x2="75" y2="136" />
        </g>
        <text className="s-pencil s-mono" x="16" y="176" fontSize="7" letterSpacing="0.6">
          DICOM · 1 OF 12
        </text>
      </Sheet>
    );
  }

    return (
    <Sheet>
      <rect className="s-fill" x="16" y="14" width="58" height="7" rx="3.5" />
      <line className="s-rule-heavy" x1="16" y1="32" x2="134" y2="32" />
      {[46, 76, 106].map((y) => (
        <g key={y}>
          <rect className="s-fill" x="16" y={y - 4} width="36" height="5" rx="2.5" />
          <g className="s-comb">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <rect key={i} x={16 + i * 15} y={y + 6} width="13" height="14" rx="1.5" />
            ))}
          </g>
        </g>
      ))}
      <g className="s-comb">
        <rect x="16" y="140" width="14" height="14" rx="1.5" />
      </g>
      <path className="s-crop-static" d="M19 147l3.5 4 7-8" />
      <rect className="s-fill" x="38" y="144" width="60" height="6" rx="3" />
    </Sheet>
  );
}

export function StepArt({ step }: { step: 1 | 2 | 3 }) {
  if (step === 1) {
    return (
      <svg viewBox="0 0 220 120" aria-hidden="true">
        <g transform="rotate(-7 78 62)">
          <rect className="s-paper-edge" x="34" y="20" width="90" height="86" rx="2" />
        </g>
        <g transform="rotate(4 78 62)">
          <rect className="s-paper-edge" x="42" y="14" width="90" height="86" rx="2" />
        </g>
        {[30, 42, 54, 66, 78].map((y, i) => (
          <rect
            key={y}
            className="s-fill"
            x="54"
            y={y}
            width={[58, 44, 62, 36, 50][i]}
            height="5"
            rx="2.5"
          />
        ))}
        <path
          className="s-crop-static"
          d="M40 22h-12v12 M146 22h12v12 M40 104h-12v-12 M146 104h12v-12"
        />
      </svg>
    );
  }

  if (step === 2) {
    return (
      <svg viewBox="0 0 220 120" aria-hidden="true">
        {[
          ["lab report", 14],
          ["prescription", 42],
          ["bill", 70],
          ["scan", 98],
        ].map(([label, y], i) => (
          <g key={label as string}>
            <rect
              className="s-paper-edge"
              x={i === 1 ? 26 : 18}
              y={y as number}
              width="150"
              height="20"
              rx="2"
            />
            <text
              className="s-pencil s-mono"
              x={(i === 1 ? 26 : 18) + 10}
              y={(y as number) + 13.5}
              fontSize="8"
              letterSpacing="0.5"
            >
              {label as string}
            </text>
            <rect
              className="s-tab"
              x={(i === 1 ? 26 : 18) + 150}
              y={y as number}
              width="26"
              height="20"
              rx="2"
            />
          </g>
        ))}
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 220 120" aria-hidden="true">
      <rect className="s-paper-edge" x="10" y="16" width="86" height="88" rx="2" />
      {[30, 42, 54, 78, 90].map((y, i) => (
        <rect
          key={y}
          className="s-fill"
          x="22"
          y={y}
          width={[56, 40, 48, 56, 32][i]}
          height="5"
          rx="2.5"
        />
      ))}
      <path
        className="s-marker"
        d="M18 60c24-1 47-1 71 0 1 4 1 8 0 12-24 1-47 1-71 0-1-4-1-8 0-12z"
      />
      <rect className="s-fill" x="23" y="63" width="46" height="5" rx="2.5" />
      <text className="s-ink s-mono" x="74" y="70" fontSize="7.5">
        9.2
      </text>
      <path className="s-crop-static" d="M22 58h-6v6 M84 58h6v6 M22 74h-6v-6 M84 74h6v-6" />
      <path
        className="s-lead"
        d="M96 66c24 0 14-30 40-30"
        strokeDasharray="3 3"
      />
      <rect className="s-ink" x="138" y="24" width="72" height="24" rx="4" />
      <text className="s-paper s-mono" x="150" y="39.5" fontSize="9">
        9.2 g/dL
      </text>
      <text className="s-pencil s-mono" x="138" y="66" fontSize="7.5" letterSpacing="0.5">
        SOURCE ATTACHED
      </text>
      <rect className="s-fill" x="138" y="76" width="60" height="5" rx="2.5" />
      <rect className="s-fill" x="138" y="88" width="44" height="5" rx="2.5" />
    </svg>
  );
}

export function Tick() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M20 6 9 17l-5-5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Struck() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect
        x="3"
        y="3"
        width="18"
        height="18"
        rx="2.5"
        stroke="currentColor"
        strokeWidth="1.4"
        opacity="0.45"
      />
      <path
        d="M6 18 18 6"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Seal() {
  return (
    <svg width="52" height="52" viewBox="0 0 60 60" fill="none" aria-hidden="true">
      <g transform="rotate(-11 30 30)" stroke="currentColor">
        <circle cx="30" cy="30" r="26" strokeWidth="1.4" />
        <circle cx="30" cy="30" r="21" strokeWidth="1" strokeDasharray="2 3.5" />
      </g>
      <text
        x="30"
        y="28"
        fontSize="7.5"
        textAnchor="middle"
        fill="currentColor"
        fontFamily="var(--font-mono)"
        transform="rotate(-11 30 30)"
      >
        NOT A
      </text>
      <text
        x="30"
        y="38"
        fontSize="7.5"
        textAnchor="middle"
        fill="currentColor"
        fontFamily="var(--font-mono)"
        transform="rotate(-11 30 30)"
      >
        DEVICE
      </text>
    </svg>
  );
}
