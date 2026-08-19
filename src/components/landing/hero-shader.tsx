"use client";

import { useEffect, useState } from "react";
import { GrainGradient } from "@paper-design/shaders-react";

export function HeroShader() {
  const [animate, setAnimate] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setAnimate(!mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  return (
    <GrainGradient
      colorBack="#16131f"
      colors={["#16131f", "#3f4750", "#c3d3c9", "#cdf525"]}
      softness={0.8}
      intensity={0.3}
      noise={0.38}
      shape="ripple"
      speed={animate ? 0.22 : 0}
      scale={1.35}
      rotation={160}
      offsetY={-0.35}
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
    />
  );
}
