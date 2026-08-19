"use client";

import { useEffect, useState } from "react";
import { GrainGradient } from "@paper-design/shaders-react";

export function LoginCover() {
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
      softness={0.72}
      intensity={0.38}
      noise={0.34}
      shape="corners"
      speed={animate ? 0.35 : 0}
      scale={1.1}
      rotation={205}
      offsetY={0.18}
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
    />
  );
}
