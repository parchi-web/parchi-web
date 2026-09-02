"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { GrainGradient } from "@paper-design/shaders-react";
import { motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";

import { Mark } from "@/components/icons";

const STICKERS = [
  { text: "what was her\nhaemoglobin last winter", at: "top-[22%] left-[3%]", rot: -7 },
  { text: "is the discharge\nsummary in here", at: "top-[46%] left-[1%]", rot: 5 },
  { text: "which bills are missing\nfor the claim", at: "bottom-[16%] left-[5%]", rot: -4 },
  { text: "every report\nfrom dr. menon", at: "top-[20%] right-[3%]", rot: 6 },
  { text: "show me the sugar\nreadings since june", at: "top-[47%] right-[1%]", rot: -5 },
  { text: "when was the\nlast thyroid panel", at: "bottom-[15%] right-[4%]", rot: 4 },
];

function Ground() {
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
      colorBack="#c3d3c9"
      colors={["#c3d3c9", "#dfe7de", "#a9bdb0", "#cdf525"]}
      softness={0.95}
      intensity={0.22}
      noise={0.42}
      shape="blob"
      speed={animate ? 0.16 : 0}
      scale={1.6}
      rotation={40}
      offsetY={0.25}
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
    />
  );
}

export function Hero() {
  return (
    <section className="px-3 pt-3">
      <div className="relative overflow-hidden rounded-2xl bg-drape">
        <Ground />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-paper/70"
        />

        {STICKERS.map((s, i) => (
          <motion.span
            key={s.text}
            initial={{ opacity: 0, y: 10, rotate: s.rot }}
            animate={{ opacity: 1, y: 0, rotate: s.rot }}
            transition={{ delay: 0.35 + i * 0.07, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className={`sticker pointer-events-none absolute hidden max-w-[9.5rem] text-[0.8125rem] leading-tight font-semibold whitespace-pre-line lg:block ${s.at}`}
          >
            {s.text}
          </motion.span>
        ))}

        <div className="relative flex flex-col items-center px-6 pt-16 pb-0 text-center sm:pt-24">
          <Link
            href="/login?intent=start"
            className="inline-flex items-center gap-2 rounded-full border border-ink/10 bg-paper/80 py-1.5 pr-4 pl-1.5 text-[0.8125rem] backdrop-blur-sm transition-colors hover:bg-paper"
          >
            <span className="rounded-full bg-ink px-2.5 py-1 text-[0.6875rem] text-paper">
              India first
            </span>
            Free while we are building
            <HugeiconsIcon icon={ArrowRight01Icon} size={14} strokeWidth={2} />
          </Link>

          <h1 className="mt-9 max-w-3xl text-[clamp(2.25rem,5.4vw,3.75rem)] leading-[1.18] font-bold tracking-[-0.03em] text-balance">
            the folder you already carry,{" "}
            <span className="box-decoration-clone bg-marker px-2.5 py-0.5">
              finally answerable
            </span>
          </h1>

          <p className="mt-6 max-w-lg text-[1rem] leading-relaxed text-graphite">
            Photograph every report, prescription and bill. Ask anything. Each
            answer arrives with the patch of the page it was read from.
          </p>

          <Link
            href="/login?intent=start"
            className="mt-8 inline-flex items-center gap-2.5 rounded-full bg-ink px-6 py-3.5 text-[0.9375rem] text-paper shadow-[0_10px_30px_-12px_rgba(22,19,31,0.55)] transition-opacity hover:opacity-90"
          >
            <Mark size={16} className="text-marker" />
            Open your record
          </Link>

          <p className="mt-4 text-[0.8125rem] text-graphite">
            already have one?{" "}
            <Link href="/login" className="underline underline-offset-4">
              sign in
            </Link>
          </p>

          <div className="mt-14 w-full max-w-2xl translate-y-px">
            <div className="rounded-t-xl border border-b-0 border-ink/12 bg-paper p-5 shadow-[0_-10px_40px_-20px_rgba(22,19,31,0.4)] sm:p-7">
              <div className="flex items-baseline justify-between">
                <span className="text-[0.6875rem] font-semibold tracking-[0.12em] uppercase">
                  Sunrise Pathology
                </span>
                <span className="text-[0.6875rem] text-pencil">14 MAR 2026</span>
              </div>
              <div className="mt-2 h-px w-full bg-ink/25" />

              <div className="mt-4 flex flex-col gap-2 text-left">
                <div className="flex items-center justify-between bg-marker px-3 py-2">
                  <span className="text-[0.875rem]">Haemoglobin</span>
                  <span className="flex items-baseline gap-3">
                    <span className="text-[0.875rem] font-semibold text-flag">9.2</span>
                    <span className="text-[0.6875rem] text-ink/50">13.0 - 17.0</span>
                  </span>
                </div>
                {[
                  ["RBC count", "4.1", "4.5 - 5.5"],
                  ["Platelets", "2.41", "1.5 - 4.1"],
                ].map(([n, v, r]) => (
                  <div
                    key={n}
                    className="flex items-center justify-between px-3 py-2 text-pencil"
                  >
                    <span className="text-[0.875rem]">{n}</span>
                    <span className="flex items-baseline gap-3">
                      <span className="text-[0.875rem]">{v}</span>
                      <span className="text-[0.6875rem]">{r}</span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
