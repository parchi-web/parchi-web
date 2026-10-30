import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { brand } from "@/lib/site";

export const alt =
  "Parchi. An out-patient parchi slip that reads: the folder you already carry, finally answerable. The haemoglobin row is highlighted and the slip is stamped filed.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const RULE = "rgba(22,19,31,0.14)";
const PENCIL = "#5d6670";

async function font(file: string) {
  try {
    const data = await readFile(path.join(process.cwd(), "public/fonts", file));
    return Uint8Array.from(data).buffer as ArrayBuffer;
  } catch {
    return null;
  }
}

function Field({
  label,
  value,
  width,
}: {
  label: string;
  value: string;
  width: number;
}) {
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 12, width }}>
      <span
        style={{
          fontSize: 15,
          letterSpacing: 2,
          color: PENCIL,
          textTransform: "uppercase",
        }}
      >
        {label}
      </span>
      <span
        style={{
          display: "flex",
          flex: 1,
          fontSize: 22,
          paddingBottom: 4,
          borderBottom: `2px dashed rgba(22,19,31,0.3)`,
        }}
      >
        {value}
      </span>
    </div>
  );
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
        justifyContent: "center",
        background: brand.drape,
        color: brand.ink,
        fontFamily: fonts.length ? "e-Ukraine" : "sans-serif",
        position: "relative",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 70,
          left: 230,
          width: 760,
          height: 640,
          background: "rgba(252,251,248,0.7)",
          transform: "rotate(1.6deg)",
          boxShadow: "0 18px 40px rgba(22,19,31,0.18)",
        }}
      />

      <div
        style={{
          position: "absolute",
          top: 52,
          left: 220,
          width: 760,
          height: 640,
          display: "flex",
          flexDirection: "column",
          background: brand.paper,
          transform: "rotate(-0.6deg)",
          boxShadow: "0 22px 48px rgba(22,19,31,0.26)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            padding: "14px 40px",
            borderBottom: "3px dashed rgba(22,19,31,0.25)",
            fontSize: 15,
          }}
        >
          <span
            style={{
              letterSpacing: 3,
              color: PENCIL,
              textTransform: "uppercase",
            }}
          >
            Keep this half
          </span>
          <span style={{ fontWeight: 700 }}>Regn. No. 0417</span>
        </div>

        <div
          style={{
            position: "absolute",
            right: 44,
            top: 92,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            padding: "4px 14px",
            border: "4px solid rgba(22,19,31,0.55)",
            color: "rgba(22,19,31,0.55)",
            fontSize: 20,
            fontWeight: 700,
            letterSpacing: 5,
            transform: "rotate(-11deg)",
          }}
        >
          FILED
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            padding: "26px 40px 0",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              paddingBottom: 14,
              borderBottom: `4px solid ${brand.ink}`,
            }}
          >
            <span
              style={{
                fontSize: 54,
                fontWeight: 700,
                letterSpacing: 18,
                lineHeight: 1,
              }}
            >
              PARCHI
            </span>
            <span
              style={{
                marginTop: 8,
                fontSize: 14,
                letterSpacing: 4,
                color: PENCIL,
                textTransform: "uppercase",
              }}
            >
              Family records | out-patient slip
            </span>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              padding: "26px 0 22px",
              fontSize: 40,
              fontWeight: 700,
              letterSpacing: -1.5,
              lineHeight: 1.12,
            }}
          >
            <span style={{ whiteSpace: "nowrap" }}>
              The folder you already carry,
            </span>
            <span style={{ display: "flex", gap: 14 }}>
              <span>finally</span>
              <span style={{ display: "flex", position: "relative" }}>
                <span
                  style={{
                    position: "absolute",
                    left: -6,
                    right: -6,
                    bottom: -2,
                    height: 16,
                    borderRadius: 8,
                    background: brand.marker,
                    transform: "rotate(-1.2deg)",
                  }}
                />
                <span style={{ position: "relative" }}>answerable.</span>
              </span>
            </span>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              position: "relative",
            }}
          >
            <Field label="Name" value="Asha Kulkarni" width={420} />
            <Field label="Date" value="14.03.2026" width={230} />
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              marginTop: 26,
              paddingTop: 16,
              borderTop: `2px solid ${RULE}`,
              gap: 26,
            }}
          >
            <span
              style={{
                fontSize: 15,
                letterSpacing: 2,
                color: PENCIL,
                textTransform: "uppercase",
                width: 150,
              }}
            >
              Investigations
            </span>
            <span
              style={{
                display: "flex",
                background: brand.marker,
                padding: "2px 8px",
                fontSize: 22,
              }}
            >
              Haemoglobin
            </span>
            <span style={{ fontSize: 22, fontWeight: 700 }}>9.2</span>
            <span style={{ fontSize: 18, color: PENCIL }}>
              file 01 | page 1 | row 2
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              marginTop: 18,
              paddingTop: 16,
              borderTop: `2px solid ${RULE}`,
              gap: 26,
            }}
          >
            <span
              style={{
                fontSize: 15,
                letterSpacing: 2,
                color: PENCIL,
                textTransform: "uppercase",
                width: 150,
              }}
            >
              Rx
            </span>
            <span style={{ display: "flex", flex: 1, fontSize: 22, whiteSpace: "nowrap" }}>Photograph every report and bill</span>
            <span style={{ fontSize: 22, fontWeight: 700 }}>1-0-0</span>
          </div>
        </div>
      </div>
    </div>,
    { ...size, fonts },
  );
}
