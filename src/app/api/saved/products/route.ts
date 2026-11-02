import { NextResponse } from "next/server";
import { getProductsByIds } from "@/lib/products";
import { listSavedIds, sanitizeIds } from "@/lib/saved";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

/** Products for the Saved page: the account's list when signed in, otherwise the ids the browser sends. */
export async function GET(req: Request) {
  const session = await getSession();
  const fromQuery = sanitizeIds(new URL(req.url).searchParams.get("ids")?.split(","));
  const ids = session ? await listSavedIds(session.user.id).catch(() => []) : fromQuery;
  const products = await getProductsByIds(ids).catch(() => []);
  const order = new Map(ids.map((id, i) => [id, i]));
  products.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  return NextResponse.json({ products });
}
