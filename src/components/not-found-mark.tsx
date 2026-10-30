import { DoodleLine } from "@/components/doodle";

export function NotFoundMark({ size = "clamp(7rem,22vw,15rem)" }: { size?: string }) {
  return (
    <span
      className="relative mb-[0.22em] inline-block self-start leading-[0.8]"
      style={{ fontSize: size }}
    >
      <span className="relative block font-medium tracking-[-0.06em] tabular-nums">404</span>
      <DoodleLine className="absolute inset-x-[-0.04em] -bottom-[0.2em] h-[0.24em] w-[calc(100%+0.08em)]" />
    </span>
  );
}
