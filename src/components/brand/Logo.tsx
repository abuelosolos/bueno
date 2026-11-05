import { cn } from "@/lib/utils";

/**
 * Bueno mark: a solid, rounded triangle (96×84 in a 100×84 box). Colour comes from `currentColor`.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 84" className={cn("h-auto", className)} role="img" aria-label="Bueno" fill="none">
      <path d="M57.75 4.42 L96.75 70.42 A9 9 0 0 1 89.00 84.00 L11.00 84.00 A9 9 0 0 1 3.25 70.42 L42.25 4.42 A9 9 0 0 1 57.75 4.42 Z" fill="currentColor" />
    </svg>
  );
}

/**
 * Store logo: the Abuelo icon plus the "Bueno." wordmark (medium Poppins, black). Size it with a `text-*` class;
 * the icon scales with it. Beside the text by default, above it with `stacked` (auth pages), or alone with `iconOnly` (navbar).
 */
export function Logo({ className, stacked, iconOnly }: { className?: string; stacked?: boolean; iconOnly?: boolean }) {
  return (
    <span
      aria-label="Bueno"
      role="img"
      className={cn("inline-flex items-center leading-none text-black", stacked ? "flex-col gap-[0.2em]" : "gap-[0.3em]", className)}
    >
      {/* plain <img>: static SVG artwork from /public */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/abuelo.svg" alt="" aria-hidden width={704} height={731} className={"h-[1em] w-auto"} />
      {!iconOnly && <span aria-hidden className="font-brand font-medium tracking-tight">Bueno.</span>}
    </span>
  );
}
