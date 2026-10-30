"use client";

import { cn } from "@/lib/utils";

const THUMB = 28; // keep in step with .size-slider in globals.css

/** Size picker as a stepped slider: the chosen size is shown above, the stops are labelled below. Works for shoe and clothing sizes alike. */
export function SizeSlider({
  sizes,
  value,
  error,
  onChange,
}: {
  sizes: string[];
  value: string | null;
  error?: boolean;
  onChange: (size: string) => void;
}) {
  const last = Math.max(sizes.length - 1, 1);
  const idx = value ? sizes.indexOf(value) : -1;
  const pct = idx < 0 ? 0 : (idx / last) * 100;
  const at = (i: number) => `calc(${THUMB / 2}px + (100% - ${THUMB}px) * ${i / last})`;

  return (
    <div>
      <p className={cn("mb-3 text-fs-16 font-medium", error && "text-sale")} aria-live="polite">
        {error ? "Please select a size" : value ? <>Size: <span className="font-normal text-mute">{value}</span></> : "Select Size"}
      </p>
      <input
        type="range"
        aria-label="Size"
        aria-valuetext={value ?? "No size selected"}
        min={0}
        max={sizes.length - 1}
        step={1}
        value={Math.max(idx, 0)}
        data-empty={idx < 0 ? "" : undefined}
        data-error={error && idx < 0 ? "" : undefined}
        style={{ "--fill": `calc(${THUMB / 2}px + (100% - ${THUMB}px) * ${pct / 100})` } as React.CSSProperties}
        onChange={(e) => onChange(sizes[Number(e.target.value)])}
        // dragging nothing (a tap on the first stop) never fires change, so pick it on release
        onPointerUp={(e) => idx < 0 && onChange(sizes[Number((e.target as HTMLInputElement).value)])}
        className="size-slider"
      />
      <div className="relative mt-1 h-6" aria-hidden>
        {sizes.map((s, i) => (
          <button
            key={s}
            type="button"
            tabIndex={-1}
            onClick={() => onChange(s)}
            style={{ left: at(i) }}
            className={cn(
              "absolute top-0 -translate-x-1/2 px-1 text-fs-14 transition-colors",
              value === s ? "font-medium text-ink" : "text-mute hover:text-ink",
            )}
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}
