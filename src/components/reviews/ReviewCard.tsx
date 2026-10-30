import { Stars } from "@/components/reviews/Stars";
import type { Review } from "@/lib/mock-reviews";
import { timeAgo } from "@/lib/time-ago";

const initialsOf = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "X";

/** One review: avatar + name with the stars on the right, then the text and when it was posted. */
export function ReviewCard({ review }: { review: Review }) {
  return (
    <article className="flex h-full flex-col rounded-[12px] border border-hairline-soft bg-white p-4 md:p-5">
      <header className="flex items-center gap-3">
        <div aria-hidden className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-cloud text-fs-14 font-medium">
          {/* eslint-disable-next-line @next/next/no-img-element -- plain img: avatar hosts vary */}
          {review.image ? <img src={review.image} alt="" className="size-full object-cover" /> : initialsOf(review.name)}
        </div>
        <p className="min-w-0 flex-1 truncate text-fs-16 font-medium">{review.name}</p>
        <Stars rating={review.rating} />
      </header>
      <p className="mt-3 flex-1 text-fs-16 text-ash">{review.body}</p>
      <time dateTime={review.createdAt} className="mt-3 block text-fs-14 text-mute">
        {timeAgo(review.createdAt)}
      </time>
    </article>
  );
}
