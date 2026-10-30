"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { products, reviewSnoozes, reviews } from "@/db/schema";
import { sendCustomerEmail, adminEmails } from "@/lib/email";
import { canReview } from "@/lib/reviews";
import { snoozeUntil } from "@/lib/reviews-config";
import { requireUser } from "@/lib/session";
import { reviewSchema } from "@/lib/validation";

export type ReviewState = { ok?: boolean; error?: string };

/** "Maybe later": hide the review prompt for this user for a while. */
export async function snoozeReviewPrompt(): Promise<void> {
  const { user } = await requireUser("/account");
  const until = snoozeUntil();
  await getDb()
    .insert(reviewSnoozes)
    .values({ userId: user.id, snoozedUntil: until })
    .onConflictDoUpdate({ target: reviewSnoozes.userId, set: { snoozedUntil: until } });
}

/** Saves a pending review. Eligibility is re-checked here: only someone with a delivered order containing the product. */
export async function submitReview(productId: string, input: { rating: number; body: string }): Promise<ReviewState> {
  const { user } = await requireUser("/account");
  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check your review and try again." };

  const orderId = await canReview(user.id, productId);
  if (!orderId) return { error: "You can review a product once it has been delivered to you." };

  const db = getDb();
  const inserted = await db
    .insert(reviews)
    .values({ productId, userId: user.id, orderId, rating: parsed.data.rating, body: parsed.data.body })
    .onConflictDoNothing()
    .returning({ id: reviews.id });
  if (inserted.length === 0) return { error: "You have already reviewed this product." };

  revalidatePath("/admin/reviews");

  const [product] = await db.select({ name: products.name }).from(products).where(eq(products.id, productId));
  const owner = adminEmails()[0];
  if (owner) {
    await sendCustomerEmail({
      to: owner,
      subject: `New review for ${product?.name ?? "a product"}`,
      text: `${user.name} left a ${parsed.data.rating}-star review and it is waiting for approval.\n\n"${parsed.data.body}"\n\nReview it in the admin under Reviews.`,
    });
  }
  return { ok: true };
}
