"use client";

import { CheckCircle, Star, X } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { snoozeReviewPrompt, submitReview } from "@/app/account/review-actions";
import { Button } from "@/components/ui/Button";
import { fieldClass, FieldWrap } from "@/components/ui/Field";
import { authClient } from "@/lib/auth-client";
import { hidesSiteChrome } from "@/lib/chrome";
import { EASE } from "@/lib/motion";
import type { ReviewTarget } from "@/lib/reviews";
import { cn } from "@/lib/utils";
import { REVIEW_MAX, reviewSchema } from "@/lib/validation";

type Step = "ask" | "form" | "thanks";

/** Centred modal shell: dimmed page, white card scaling in. */
function Modal({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-[80] grid place-items-center p-4">
      <motion.div className="absolute inset-0 bg-black/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className="relative w-full max-w-md rounded-[24px] bg-white p-6 md:p-8"
        initial={{ opacity: 0, scale: 0.92, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0, transition: { duration: 0.3, ease: EASE } }}
        exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.18, ease: EASE } }}
      >
        <button type="button" aria-label="Close" onClick={onClose} className="absolute right-4 top-4 grid size-10 place-items-center rounded-full bg-cloud">
          <X size={18} aria-hidden />
        </button>
        {children}
      </motion.div>
    </div>
  );
}

/** Pick 1-5 gold stars. */
function StarPicker({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <div role="radiogroup" aria-label="Rating" className="flex justify-center gap-1" onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n === 1 ? "" : "s"}`}
          onClick={() => onChange(n)}
          onMouseEnter={() => setHover(n)}
          className="grid size-12 place-items-center rounded-full transition active:scale-95 focus-visible:outline-2 focus-visible:outline-ink"
        >
          <Star size={36} weight={n <= shown ? "fill" : "regular"} aria-hidden className={n <= shown ? "text-star" : "text-hairline"} />
        </button>
      ))}
    </div>
  );
}

/**
 * Asks a customer to review a delivered product: "How was it?" (Maybe later / Review now), then stars + text,
 * then a thank-you. The server decides when to ask (see /api/reviews/prompt); "Maybe later" hides it for a day.
 */
export function ReviewPrompt() {
  const pathname = usePathname();
  const { data: session } = authClient.useSession();
  const [target, setTarget] = useState<ReviewTarget | null>(null);
  const [step, setStep] = useState<Step | null>(null);
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState("");
  const [errors, setErrors] = useState<{ rating?: string; body?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);
  const asked = useRef(false);
  const userId = session?.user.id;
  const hidden = hidesSiteChrome(pathname) || pathname.startsWith("/checkout");

  // Ask once per page load, a moment after the person arrives.
  useEffect(() => {
    if (!userId || hidden || asked.current) return;
    asked.current = true;
    const t = setTimeout(async () => {
      const res = await fetch("/api/reviews/prompt").catch(() => null);
      if (res?.status !== 200) return;
      setTarget(await res.json());
      setStep("ask");
    }, 2500);
    return () => {
      clearTimeout(t);
      asked.current = false;
    };
  }, [userId, hidden]);

  if (!target || !step || hidden) return null;

  const later = () => {
    setStep(null);
    void snoozeReviewPrompt();
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = reviewSchema.safeParse({ rating, body });
    if (!parsed.success) {
      const next: typeof errors = {};
      for (const i of parsed.error.issues) next[i.path[0] as "rating" | "body"] ??= i.message;
      return setErrors(next);
    }
    setErrors({});
    setBusy(true);
    const r = await submitReview(target!.productId, parsed.data);
    setBusy(false);
    if (r.error) return setErrors({ form: r.error });
    setStep("thanks");
  }

  return (
    <AnimatePresence>
      {step === "ask" && (
        <Modal key="ask" label="Review your purchase" onClose={later}>
          <div className="text-center">
            {target.image && (
              // eslint-disable-next-line @next/next/no-img-element -- small product thumbnail from any catalogue host
              <img src={target.image} alt="" className="mx-auto mb-4 size-24 rounded-[16px] bg-cloud object-cover" />
            )}
            <h2 className="text-fs-24 font-medium leading-tight">How was your {target.name}?</h2>
            <p className="mt-2 text-fs-16 text-mute">Did you enjoy it? Your rating helps other shoppers.</p>
            <div className="mt-6 flex gap-2">
              <Button variant="secondary" className="flex-1" onClick={later}>Maybe later</Button>
              <Button className="flex-1" onClick={() => setStep("form")}>Review now</Button>
            </div>
          </div>
        </Modal>
      )}
      {step === "form" && (
        <Modal key="form" label="Write a review" onClose={later}>
          <form onSubmit={submit} noValidate className="space-y-4 text-center">
            <h2 className="pr-8 text-fs-24 font-medium leading-tight">Rate {target.name}</h2>
            <FieldWrap error={errors.rating}>
              <StarPicker value={rating} onChange={(n) => { setRating(n); setErrors((e) => ({ ...e, rating: undefined })); }} />
            </FieldWrap>
            <FieldWrap error={errors.body}>
              <label className="block text-left">
                <span className="sr-only">Your review</span>
                <textarea
                  value={body}
                  onChange={(e) => { setBody(e.target.value); setErrors((x) => ({ ...x, body: undefined })); }}
                  rows={5}
                  maxLength={REVIEW_MAX}
                  placeholder="Tell us what you thought: fit, quality, comfort…"
                  aria-invalid={errors.body ? true : undefined}
                  className={cn(fieldClass, "h-auto resize-none py-3")}
                />
              </label>
            </FieldWrap>
            {errors.form && <p role="alert" className="text-fs-14 font-medium text-sale">{errors.form}</p>}
            <Button type="submit" disabled={busy} className="w-full">{busy ? "Submitting…" : "Submit review"}</Button>
          </form>
        </Modal>
      )}
      {step === "thanks" && (
        <Modal key="thanks" label="Review submitted" onClose={() => setStep(null)}>
          <div className="text-center">
            <CheckCircle size={48} weight="fill" aria-hidden className="mx-auto" />
            <h2 className="mt-4 text-fs-24 font-medium leading-tight">Review submitted</h2>
            <p className="mt-2 text-fs-16 text-mute">Thank you! Your review will appear on the product page once we've checked it.</p>
            <Button className="mt-6 w-full" onClick={() => setStep(null)}>Done</Button>
          </div>
        </Modal>
      )}
    </AnimatePresence>
  );
}
