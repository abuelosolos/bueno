import { and, desc, eq } from "drizzle-orm";
import { getDb, hasDb } from "@/db";
import { savedProducts } from "@/db/schema";

export const MAX_SAVED = 50;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG = /^[a-z0-9][a-z0-9-]{0,79}$/i;

/** Valid, unique product ids, capped. Without a database the demo catalogue uses slugs as ids. */
export function sanitizeIds(input: unknown, allowSlugs = !hasDb()): string[] {
  if (!Array.isArray(input)) return [];
  const ok = input.filter((v): v is string => typeof v === "string" && (UUID.test(v) || (allowSlugs && SLUG.test(v))));
  return [...new Set(ok)].slice(0, MAX_SAVED);
}

/** A user's saved product ids, newest first. */
export async function listSavedIds(userId: string): Promise<string[]> {
  if (!hasDb()) return [];
  const rows = await getDb()
    .select({ id: savedProducts.productId })
    .from(savedProducts)
    .where(eq(savedProducts.userId, userId))
    .orderBy(desc(savedProducts.createdAt));
  return rows.map((r) => r.id);
}

/** Adds ids (ignoring ones already saved) and returns the full list. Unknown product ids are skipped. */
export async function mergeSaved(userId: string, ids: string[]): Promise<string[]> {
  if (!hasDb()) return [];
  const db = getDb();
  for (const productId of ids) {
    // one at a time so a deleted product's foreign-key failure only skips that id
    await db.insert(savedProducts).values({ userId, productId }).onConflictDoNothing().catch(() => {});
  }
  return listSavedIds(userId);
}

export async function setSaved(userId: string, productId: string, on: boolean) {
  const db = getDb();
  if (on) await db.insert(savedProducts).values({ userId, productId }).onConflictDoNothing();
  else await db.delete(savedProducts).where(and(eq(savedProducts.userId, userId), eq(savedProducts.productId, productId)));
}
