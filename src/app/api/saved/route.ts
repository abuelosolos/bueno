import { NextResponse } from "next/server";
import { z } from "zod";
import { listSavedIds, mergeSaved, sanitizeIds, setSaved } from "@/lib/saved";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

const unauthorized = () => NextResponse.json({ error: "Sign in to sync saved items." }, { status: 401 });

/** The signed-in user's saved product ids. */
export async function GET() {
  const session = await getSession();
  if (!session) return unauthorized();
  return NextResponse.json({ ids: await listSavedIds(session.user.id) });
}

/** Merges the browser's saved ids into the account and returns the full list. */
export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return unauthorized();
  const body = (await req.json().catch(() => null)) as { ids?: unknown } | null;
  return NextResponse.json({ ids: await mergeSaved(session.user.id, sanitizeIds(body?.ids)) });
}

const toggle = z.object({ productId: z.string(), on: z.boolean() });

/** Saves or unsaves one product. Idempotent. */
export async function PUT(req: Request) {
  const session = await getSession();
  if (!session) return unauthorized();
  const parsed = toggle.safeParse(await req.json().catch(() => null));
  const [productId] = parsed.success ? sanitizeIds([parsed.data.productId]) : [];
  if (!parsed.success || !productId) return NextResponse.json({ error: "Invalid product." }, { status: 400 });
  try {
    await setSaved(session.user.id, productId, parsed.data.on);
  } catch {
    return NextResponse.json({ error: "Couldn't update saved items." }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
