import { cn } from "@/lib/utils";

export function Bracket({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-[0.6875rem] tracking-[0.18em] uppercase",
        className,
      )}
    >
      <span aria-hidden>[</span>
      {children}
      <span aria-hidden>]</span>
    </span>
  );
}

export function Marker({ className }: { className?: string }) {
  return (
    <span className={cn("inline-block size-1.5 bg-marker align-middle", className)} />
  );
}

export function Lattice({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "lattice pointer-events-none absolute inset-0 hidden md:block",
        className,
      )}
    />
  );
}

export function RuleY({ className }: { className?: string }) {
  return <div aria-hidden className={cn("rule-dashed h-px w-full", className)} />;
}

export function Frame({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("relative", className)}>
      <Lattice />
      <div className="relative mx-auto w-full max-w-6xl px-6">{children}</div>
    </section>
  );
}
