export default function Slip() {
  return (
    <svg
      className="art__slip"
      viewBox="0 0 380 480"
      role="img"
      aria-label="A pathology lab slip. The haemoglobin row reads 9.2 g/dL against a reference range of 13.0 to 17.0, marked low by the lab."
    >
      <g className="s-paper" opacity="0.5">
        <rect x="30" y="30" width="332" height="436" rx="3" />
      </g>
      <g className="s-paper" opacity="0.78">
        <rect x="22" y="19" width="338" height="446" rx="3" />
      </g>

      <rect
        className="s-paper"
        x="12"
        y="10"
        width="344"
        height="454"
        rx="3"
      />

      <text className="s-ink s-mono" x="38" y="50" fontSize="11" letterSpacing="1.1">
        SUNRISE PATHOLOGY
      </text>
      <text className="s-pencil s-mono" x="38" y="64" fontSize="7.5" letterSpacing="0.6">
        HAEMATOLOGY · COMPLETE BLOOD COUNT
      </text>

      <g className="s-ink" opacity="0.85">
        {[0, 4, 6, 11, 13, 17, 22, 24, 29, 33, 35, 40, 44, 48, 53, 55].map(
          (x, i) => (
            <rect
              key={x}
              x={252 + x}
              y="38"
              width={i % 3 === 0 ? 2.6 : 1.2}
              height="24"
            />
          ),
        )}
      </g>
      <text className="s-pencil s-mono" x="252" y="72" fontSize="6.5" letterSpacing="0.8">
        SPL/26/004182
      </text>

      <line className="s-rule-heavy" x1="38" y1="84" x2="330" y2="84" />

      <text className="s-pencil s-mono" x="38" y="104" fontSize="6.5" letterSpacing="0.9">
        PATIENT
      </text>
      <rect className="s-fill" x="38" y="110" width="104" height="8" rx="4" />
      <rect className="s-fill" x="38" y="124" width="66" height="8" rx="4" />

      <text className="s-pencil s-mono" x="212" y="104" fontSize="6.5" letterSpacing="0.9">
        COLLECTED
      </text>
      <text className="s-ink s-mono" x="212" y="119" fontSize="9.5">
        14 MAR 2026
      </text>

      <line className="s-rule" x1="38" y1="148" x2="330" y2="148" />
      <text className="s-pencil s-mono" x="38" y="163" fontSize="6.5" letterSpacing="0.9">
        TEST
      </text>
      <text className="s-pencil s-mono" x="214" y="163" fontSize="6.5" letterSpacing="0.9">
        RESULT
      </text>
      <text className="s-pencil s-mono" x="266" y="163" fontSize="6.5" letterSpacing="0.9">
        REFERENCE
      </text>
      <line className="s-rule" x1="38" y1="171" x2="330" y2="171" />

      {[192, 218].map((y, i) => (
        <g key={y} className="s-fill">
          <rect x="38" y={y - 5} width={i === 0 ? 96 : 118} height="8" rx="4" />
          <rect x="214" y={y - 5} width="26" height="8" rx="4" />
          <rect x="266" y={y - 5} width="52" height="8" rx="4" />
        </g>
      ))}

      <path
        className="s-marker draw-marker"
        d="M31 237c72-2 143-3 215-2 32 0 63-1 92 1 3 9 2 20 0 29-64 3-129 1-193 2-38 0-76 1-114-2-3-9-3-19 0-28z"
      />
      <text className="s-ink" x="38" y="256" fontSize="12">
        Haemoglobin
      </text>
      <text className="s-flag s-mono" x="214" y="256" fontSize="12.5">
        9.2
      </text>
      <text className="s-pencil s-mono" x="266" y="256" fontSize="8.5">
        13.0-17.0
      </text>

      <path
        className="s-crop draw-crop"
        d="M40 228h-14v14 M328 228h14v14 M40 274h-14v-14 M328 274h14v-14"
      />

      {[290, 316, 342].map((y, i) => (
        <g key={y} className="s-fill">
          <rect
            x="38"
            y={y - 5}
            width={[126, 88, 108][i]}
            height="8"
            rx="4"
          />
          <rect x="214" y={y - 5} width="26" height="8" rx="4" />
          <rect x="266" y={y - 5} width="52" height="8" rx="4" />
        </g>
      ))}

      <line className="s-rule" x1="38" y1="374" x2="330" y2="374" />

      <path
        className="s-scrawl"
        d="M42 412c8-16 12 6 18-6s6 12 13 2 9 8 15-4 8 10 14 0 10 6 16-2 12 5 20-3"
      />
      <text className="s-pencil s-mono" x="42" y="436" fontSize="6.5" letterSpacing="0.7">
        ELECTRONICALLY GENERATED · PAGE 2 OF 4
      </text>

      <g className="s-stamp" transform="rotate(-13 288 400)">
        <circle cx="288" cy="400" r="31" />
        <circle cx="288" cy="400" r="25.5" strokeDasharray="2 3.5" />
        <text className="s-mono" x="288" y="396" fontSize="7" textAnchor="middle">
          SUNRISE
        </text>
        <text className="s-mono" x="288" y="407" fontSize="6" textAnchor="middle">
          PATH LAB
        </text>
      </g>
    </svg>
  );
}
