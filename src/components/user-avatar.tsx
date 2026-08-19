"use client";

import { GradientAvatar } from "@outpacelabs/avatars";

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
    <GradientAvatar
      seed={seed.trim().toLowerCase()}
      size={size}
      pattern="dither"
      radius="9999px"
      colors={BRAND}
      className={className}
    />
  );
}
