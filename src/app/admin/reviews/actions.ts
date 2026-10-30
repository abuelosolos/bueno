"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { products, reviews } from "@/db/schema";
import { revalidateCatalogue } from "@/lib/revalidate";
import { requireAdmin } from "@/lib/session";

export type ReviewActionState = { ok?: boolean; error?: string };

async function slugOf(productId: string) {
  const [p] = await getDb().select({ slug: products.slug }).from(products).where(eq(products.id, productId));
  return p?.slug;
}

export async function approveReview(id: string): Promise<ReviewActionState> {
  await requireAdmin("/admin/reviews");
  const [r] = await getDb().update(reviews).set({ status: "approved", approvedAt: new Date() }).where(eq(reviews.id, id)).returning({ productId: reviews.productId });
  if (!r) return { error: "This review no longer exists." };
  revalidateCatalogue((await slugOf(r.productId)) ?? []);
  revalidatePath("/admin/reviews");
  return { ok: true };
}

export async function deleteReview(id: string): Promise<ReviewActionState> {
  await requireAdmin("/admin/reviews");
  const [r] = await getDb().delete(reviews).where(eq(reviews.id, id)).returning({ productId: reviews.productId });
  if (!r) return { error: "This review no longer exists." };
  revalidateCatalogue((await slugOf(r.productId)) ?? []);
  revalidatePath("/admin/reviews");
  return { ok: true };
}
