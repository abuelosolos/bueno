"use client";

import { CaretLeft, CaretRight } from "@phosphor-icons/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { ReviewCard } from "@/components/reviews/ReviewCard";
import type { Review } from "@/lib/mock-reviews";

const arrow =
  "grid size-10 place-items-center rounded-full bg-cloud transition hover:bg-hairline-soft active:scale-[0.97] disabled:opacity-40 disabled:hover:bg-cloud";

/** Reviews carousel: swipe on touch, arrows at the right of the header. Phones show one card with the next peeking; desktop fits three. */
export function ReviewsSection({ reviews }: { reviews: Review[] }) {
  const track = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  const measure = useCallback(() => {
    const el = track.current;
    if (!el) return;
    setEdge({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
  }, []);

  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  const scroll = (dir: 1 | -1) => {
    const el = track.current;
    const card = el?.querySelector("li");
    if (!el || !card) return;
    el.scrollBy({ left: dir * (card.getBoundingClientRect().width + 16), behavior: "smooth" });
  };

  if (reviews.length === 0) return null;
  return (
    <section aria-label="Reviews">
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="text-fs-24 font-medium">Reviews</h2>
        <div className="flex gap-2">
          <button type="button" aria-label="Previous reviews" disabled={edge.start} onClick={() => scroll(-1)} className={arrow}>
            <CaretLeft size={20} aria-hidden />
          </button>
          <button type="button" aria-label="Next reviews" disabled={edge.end} onClick={() => scroll(1)} className={arrow}>
            <CaretRight size={20} aria-hidden />
          </button>
        </div>
      </div>
      <ul
        ref={track}
        onScroll={measure}
        className="scrollbar-none -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 lg:mx-0 lg:px-0"
      >
        {reviews.map((r) => (
          <li key={r.id} className="w-[88%] shrink-0 snap-start sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-2rem)/3)]">
            <ReviewCard review={r} />
          </li>
        ))}
      </ul>
    </section>
  );
}
