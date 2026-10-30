import { and, desc, eq, gt, isNull, notExists, sql } from "drizzle-orm";
import { getDb, hasDb } from "@/db";
import { orderItems, orders, products, reviewSnoozes, reviews, user } from "@/db/schema";
import { MOCK_REVIEWS, type Review } from "./mock-reviews";
import { summarize } from "./reviews-config";

/** Approved reviews for a product page. Without a database, or before the table exists, the placeholders show. */
export async function getApprovedReviews(productId: string): Promise<Review[]> {
  if (!hasDb()) return MOCK_REVIEWS;
  try {
    const rows = await getDb()
      .select({ id: reviews.id, name: user.name, image: user.image, rating: reviews.rating, body: reviews.body, createdAt: reviews.createdAt })
      .from(reviews)
      .innerJoin(user, eq(user.id, reviews.userId))
      .where(and(eq(reviews.productId, productId), eq(reviews.status, "approved")))
      .orderBy(desc(reviews.createdAt))
      .limit(50);
    return rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }));
  } catch (err) {
    console.error("Loading reviews failed", err);
    return [];
  }
}

export const ratingSummary = (list: Review[]) => summarize(list.map((r) => r.rating));

export type AdminReview = {
  id: string;
  status: string;
  rating: number;
  body: string;
  createdAt: Date;
  userName: string;
  userEmail: string;
  productName: string;
  productSlug: string;
};

export async function listReviews(status: "pending" | "approved"): Promise<AdminReview[]> {
  return getDb()
    .select({
      id: reviews.id,
      status: reviews.status,
      rating: reviews.rating,
      body: reviews.body,
      createdAt: reviews.createdAt,
      userName: user.name,
      userEmail: user.email,
      productName: products.name,
      productSlug: products.slug,
    })
    .from(reviews)
    .innerJoin(user, eq(user.id, reviews.userId))
    .innerJoin(products, eq(products.id, reviews.productId))
    .where(eq(reviews.status, status))
    .orderBy(status === "pending" ? reviews.createdAt : desc(reviews.createdAt))
    .limit(200);
}

export async function countPendingReviews() {
  if (!hasDb()) return 0;
  try {
    const [row] = await getDb().select({ n: sql<number>`count(*)::int` }).from(reviews).where(eq(reviews.status, "pending"));
    return row?.n ?? 0;
  } catch {
    return 0;
  }
}

export type ReviewTarget = { productId: string; orderId: string; name: string; slug: string; image: string | null };

/** The product a user should be asked about: from their most recent delivered order, not yet reviewed, and not snoozed. */
export async function findReviewTarget(userId: string, now = new Date()): Promise<ReviewTarget | null> {
  if (!hasDb()) return null;
  const db = getDb();
  const [snooze] = await db.select().from(reviewSnoozes).where(and(eq(reviewSnoozes.userId, userId), gt(reviewSnoozes.snoozedUntil, now)));
  if (snooze) return null;
  const [row] = await db
    .select({ productId: products.id, orderId: orders.id, name: products.name, slug: products.slug, images: products.images })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .innerJoin(products, eq(products.id, orderItems.productId))
    .where(
      and(
        eq(orders.userId, userId),
        eq(orders.status, "delivered"),
        isNull(products.archivedAt),
        notExists(db.select({ one: sql`1` }).from(reviews).where(and(eq(reviews.userId, userId), eq(reviews.productId, orderItems.productId)))),
      ),
    )
    .orderBy(desc(orders.deliveredAt))
    .limit(1);
  return row ? { productId: row.productId, orderId: row.orderId, name: row.name, slug: row.slug, image: row.images[0] ?? null } : null;
}

/** True when the user has a delivered order containing the product and has not reviewed it yet. */
export async function canReview(userId: string, productId: string) {
  const [row] = await getDb()
    .select({ orderId: orders.id })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .where(and(eq(orders.userId, userId), eq(orders.status, "delivered"), eq(orderItems.productId, productId)))
    .orderBy(desc(orders.deliveredAt))
    .limit(1);
  return row?.orderId ?? null;
}
