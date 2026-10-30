import { Star } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";

/** Read-only star rating (gold = filled, light grey = empty). */
export function Stars({ rating, size = 16, className }: { rating: number; size?: number; className?: string }) {
  return (
    <span role="img" aria-label={`${rating} out of 5 stars`} className={cn("flex gap-0.5", className)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={size} weight="fill" aria-hidden className={n <= rating ? "text-star" : "text-hairline-soft"} />
      ))}
    </span>
  );
}
