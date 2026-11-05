"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb } from "@/db";
import { session, user } from "@/db/schema";
import { requireAdmin } from "@/lib/session";

export type UserActionState = { ok?: boolean; error?: string };

export async function makeAdmin(id: string, _prev: UserActionState, _formData: FormData): Promise<UserActionState> {
  await requireAdmin("/admin/users");
  const [row] = await getDb().update(user).set({ role: "admin", updatedAt: new Date() }).where(and(eq(user.id, id), eq(user.role, "customer"))).returning({ id: user.id });
  if (!row) return { error: "This user is no longer a customer; refresh to see their current role." };
  revalidatePath("/admin/users");
  return { ok: true };
}

export async function removeAdmin(id: string, _prev: UserActionState, _formData: FormData): Promise<UserActionState> {
  const { user: me } = await requireAdmin("/admin/users");
  if (me.id === id) return { error: "You can't remove your own admin access. Ask another admin." };
  // One guarded statement: the last admin can never be demoted, even by two simultaneous requests.
  const [row] = await getDb()
    .update(user)
    .set({ role: "customer", updatedAt: new Date() })
    .where(and(eq(user.id, id), eq(user.role, "admin"), sql`(select count(*) from ${user} where ${user.role} = 'admin') > 1`))
    .returning({ id: user.id });
  if (!row) return { error: "Couldn't remove this admin. They may already be a customer, or they are the last admin." };
  await getDb().delete(session).where(eq(session.userId, id)); // also sign them out everywhere
  revalidatePath("/admin/users");
  return { ok: true };
}
