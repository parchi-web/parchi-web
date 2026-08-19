import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { brand } from "@/lib/site";

export const alt =
  "Parchi, ten years of hospital paper, one search box. A pathology slip with the haemoglobin row highlighted.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const BAR = "rgba(22,19,31,0.12)";

function Bar({ w, y }: { w: number; y: number }) {
  return (
    <div
      style={{
        position: "absolute",
        top: y,
        left: 34,
        width: w,
        height: 9,
        borderRadius: 5,
        background: BAR,
      }}
    />
  );
}

function Value({ y }: { y: number }) {
  return (
    <div
      style={{
        position: "absolute",
        top: y,
        right: 34,
        width: 58,
        height: 9,
        borderRadius: 5,
        background: BAR,
      }}
    />
  );
}

const HEADLINE = ["Ten years of", "hospital paper,", "one search box"] as const;

async function font(file: string) {
  try {
    const data = await readFile(path.join(process.cwd(), "public/fonts", file));
    return Uint8Array.from(data).buffer as ArrayBuffer;
  } catch {
    return null;
  }
}

export default async function OpengraphImage() {
  const [bold, regular] = await Promise.all([
    font("e-Ukraine-Bold.otf"),
    font("e-Ukraine-Regular.otf"),
  ]);

  const fonts = [
    bold && { name: "e-Ukraine", data: bold, weight: 700 as const },
    regular && { name: "e-Ukraine", data: regular, weight: 400 as const },
  ].filter(Boolean) as { name: string; data: ArrayBuffer; weight: 400 | 700 }[];

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: brand.drape,
        color: brand.ink,
        fontFamily: fonts.length ? "e-Ukraine" : "sans-serif",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 0 56px 64px",
          width: 700,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <svg width="30" height="30" viewBox="0 0 24 24" fill={brand.ink}>
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              d="M0 8h16v16H0V8Zm24 0a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z"
            />
          </svg>
          <span style={{ fontSize: 30, fontWeight: 700, letterSpacing: -1 }}>
            PARCHI
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <div
            style={{
              display: "flex",
              fontSize: 58,
              fontWeight: 700,
              lineHeight: 1.12,
              letterSpacing: -1.8,
              textTransform: "uppercase",
            }}
          >
            {HEADLINE[0]}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 58,
              fontWeight: 700,
              lineHeight: 1.12,
              letterSpacing: -1.8,
              textTransform: "uppercase",
            }}
          >
            {HEADLINE[1]}
          </div>
          <div
            style={{
              display: "flex",
              alignSelf: "flex-start",
              background: brand.marker,
              padding: "2px 10px 8px",
              fontSize: 58,
              fontWeight: 700,
              lineHeight: 1.12,
              letterSpacing: -1.8,
              textTransform: "uppercase",
            }}
          >
            {HEADLINE[2]}
          </div>
        </div>

        <div style={{ display: "flex", fontSize: 23, maxWidth: 560 }}>
          Photograph the folder. Every answer arrives with the page it was read
          from.
        </div>
      </div>

      <div
        style={{
          display: "flex",
          position: "relative",
          width: 528,
          height: "100%",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 68,
            left: 12,
            width: 330,
            height: 430,
            background: brand.paper,
            borderRadius: 4,
            transform: "rotate(-2deg)",
            opacity: 0.6,
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 56,
            left: 30,
            width: 342,
            height: 448,
            display: "flex",
            flexDirection: "column",
            background: brand.paper,
            borderRadius: 4,
            boxShadow: "0 30px 50px rgba(22,19,31,0.28)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-end",
              padding: "26px 34px 12px",
              borderBottom: "1.5px solid rgba(22,19,31,0.42)",
            }}
          >
            <span
              style={{
                fontSize: 14,
                fontWeight: 700,
                letterSpacing: 0.8,
                whiteSpace: "nowrap",
              }}
            >
              SUNRISE PATHOLOGY
            </span>
            <span
              style={{
                fontSize: 11,
                color: "rgba(22,19,31,0.5)",
                whiteSpace: "nowrap",
              }}
            >
              14 MAR 2026
            </span>
          </div>

          <Bar w={150} y={92} />
          <Value y={92} />
          <Bar w={188} y={124} />
          <Value y={124} />

          <div
            style={{
              position: "absolute",
              top: 152,
              left: 22,
              width: 298,
              height: 40,
              background: brand.marker,
              borderRadius: 3,
            }}
          />
          <div
            style={{
              position: "absolute",
              top: 163,
              left: 34,
              display: "flex",
              justifyContent: "space-between",
              width: 274,
              fontSize: 17,
            }}
          >
            <span>Haemoglobin</span>
            <span style={{ color: brand.flag, fontWeight: 700 }}>9.2</span>
          </div>

          <Bar w={166} y={216} />
          <Value y={216} />
          <Bar w={132} y={248} />
          <Value y={248} />
          <Bar w={178} y={280} />
          <Value y={280} />

          <div
            style={{
              position: "absolute",
              bottom: 26,
              left: 34,
              display: "flex",
              fontSize: 11,
              color: "rgba(22,19,31,0.45)",
              letterSpacing: 0.6,
            }}
          >
            ELECTRONICALLY GENERATED
          </div>
        </div>

        <div
          style={{
            position: "absolute",
            bottom: 58,
            right: 44,
            display: "flex",
            flexDirection: "column",
            background: brand.paper,
            border: `2px solid ${brand.ink}`,
            borderRadius: 4,
            boxShadow: `10px 10px 0 ${brand.ink}`,
            padding: "16px 20px",
          }}
        >
          <div style={{ display: "flex", alignItems: "flex-end", gap: 8 }}>
            <span style={{ fontSize: 52, fontWeight: 700, letterSpacing: -2 }}>
              9.2
            </span>
            <span
              style={{
                fontSize: 18,
                color: "rgba(22,19,31,0.5)",
                paddingBottom: 8,
              }}
            >
              g/dL
            </span>
          </div>
          <div style={{ display: "flex", fontSize: 14, marginTop: 2 }}>
            read from page 2 of 4
          </div>
        </div>
      </div>
    </div>,
    { ...size, fonts: fonts.length ? fonts : undefined },
  );
}
