"use client";

import { GradientAvatar } from "@outpacelabs/avatars";

import { cn } from "@/lib/utils";

const BRAND = ["#16131f", "#cdf525", "#c3d3c9", "#a93520"];

export function UserAvatar({
  seed,
  size = 30,
  className,
}: {
  seed: string;
  size?: number;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full",
        className,
      )}
      style={{ width: size, height: size, minWidth: size, minHeight: size }}
    >
      <GradientAvatar
        seed={seed.trim().toLowerCase()}
        size={size}
        pattern="dither"
        radius="9999px"
        colors={BRAND}
      />
    </span>
  );
}
