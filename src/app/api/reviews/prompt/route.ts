import { NextResponse } from "next/server";
import { findReviewTarget } from "@/lib/reviews";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

/** The product to ask the signed-in customer to review, or 204 when there is nothing to ask. */
export async function GET() {
  const session = await getSession();
  if (!session) return new NextResponse(null, { status: 204 });
  try {
    const target = await findReviewTarget(session.user.id);
    return target ? NextResponse.json(target) : new NextResponse(null, { status: 204 });
  } catch (err) {
    console.error("Review prompt lookup failed", err);
    return new NextResponse(null, { status: 204 });
  }
}
