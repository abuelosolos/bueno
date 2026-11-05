import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { user } from "@/db/schema";
import { getAuth } from "./auth";

export type Role = "customer" | "admin";

/** Cached per request so layout, page and action share one lookup. */
export const getSession = cache(async () => {
  const requestHeaders = await headers(); // read first so callers opt into dynamic rendering
  return getAuth().api.getSession({ headers: requestHeaders });
});

export const isAdmin = (session: { user: object } | null) => (session?.user as { role?: Role } | undefined)?.role === "admin";

export async function requireUser(next = "/") {
  const session = await getSession();
  if (!session) redirect(`/sign-in?next=${encodeURIComponent(next)}`);
  return session;
}

/** Role straight from the database. The session cookie cache can lag by minutes, so never gate admin on it. */
const getFreshRole = cache(async (userId: string) => {
  const [row] = await getDb().select({ role: user.role }).from(user).where(eq(user.id, userId)).limit(1);
  return row?.role;
});

/** Server-side admin gate. Middleware only checks for a cookie; this checks the role in the database. */
export async function requireAdmin(next = "/admin") {
  const session = await getSession();
  if (!session) redirect(`/sign-in?next=${encodeURIComponent(next)}`);
  if ((await getFreshRole(session.user.id)) !== "admin") redirect("/");
  return session;
}
