"use client";

import { Mark } from "@/components/icons";

export function BrandLink() {
  return (
    <a
      href="#top"
      aria-label="Parchi, back to top"
      onClick={(e) => {
        e.preventDefault();
        window.scrollTo({
          top: 0,
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "auto"
            : "smooth",
        });
        history.replaceState(null, "", window.location.pathname);
      }}
      className="flex items-center gap-2.5 outline-none"
    >
      <Mark size={17} />
      <span className="text-[0.9375rem] font-bold tracking-tight lowercase">
        parchi
      </span>
      <span className="hidden text-[0.6875rem] tracking-[0.14em] text-pencil sm:inline">
        /par-chee/
      </span>
    </a>
  );
}
