import { ImageResponse } from "next/og";
import { brand } from "@/lib/site";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: brand.ink,
        borderRadius: 7,
      }}
    >
      <svg width="19" height="19" viewBox="0 0 24 24" fill={brand.marker}>
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M0 8h16v16H0V8Zm24 0a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z"
        />
      </svg>
    </div>,
    size,
  );
}
