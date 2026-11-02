"use client";

import { Heart } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { isSaved, useSaved } from "@/store/saved";

/**
 * Heart toggle. `icon` is the small round chip that sits on a product image; `pill` is the labelled
 * button on the product page. Filled black when saved (red is reserved for sale prices).
 */
export function SaveButton({
  productId,
  name,
  variant = "icon",
  className,
}: {
  productId: string;
  name: string;
  variant?: "icon" | "pill";
  className?: string;
}) {
  const saved = useSaved(isSaved(productId));
  const toggle = useSaved((s) => s.toggle);
  const [mounted, setMounted] = useState(false);
  const [note, setNote] = useState("");
  useEffect(() => setMounted(true), []);
  // persisted state only exists in the browser; render unsaved until mounted so server and client markup agree
  const on = mounted && saved;

  const onClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggle(productId);
    setNote(on ? `${name} removed from saved` : `${name} saved`);
  };

  const live = (
    <span role="status" aria-live="polite" className="sr-only">
      {note}
    </span>
  );

  if (variant === "pill") {
    return (
      <>
        <Button type="button" variant="outline" size="lg" aria-pressed={on} onClick={onClick} className={cn("w-full", className)}>
          <Heart size={20} weight={on ? "fill" : "regular"} aria-hidden />
          {on ? "Saved" : "Save"}
        </Button>
        {live}
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        aria-pressed={on}
        aria-label={on ? `Remove ${name} from saved` : `Save ${name}`}
        onClick={onClick}
        className={cn(
          "grid size-10 place-items-center rounded-full bg-white/95 text-ink transition duration-200 hover:bg-white active:scale-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
          className,
        )}
      >
        <Heart size={20} weight={on ? "fill" : "regular"} aria-hidden />
      </button>
      {live}
    </>
  );
}
