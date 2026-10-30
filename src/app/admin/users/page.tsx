import { asc, desc, sql } from "drizzle-orm";
import { Pill } from "@/components/account/StatusPill";
import { ActionForm } from "@/components/admin/ActionForm";
import { Card, DataTable, EmptyState, Notice, PageHeader, td } from "@/components/admin/ui/layout";
import { getDb, hasDb } from "@/db";
import { user } from "@/db/schema";
import { requireAdmin } from "@/lib/session";
import { makeAdmin, removeAdmin } from "./actions";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const { user: me } = await requireAdmin("/admin/users");
  const rows = hasDb()
    ? await getDb()
        .select({ id: user.id, name: user.name, email: user.email, role: user.role, verified: user.emailVerified, createdAt: user.createdAt })
        .from(user)
        .orderBy(sql`${user.role} = 'admin' desc`, desc(user.createdAt), asc(user.email))
        .limit(200)
    : [];

  return (
    <>
      <PageHeader title="Users" description="Admins can manage the catalogue, orders and other admins. Promote someone after they have signed up; changes apply the next time their session refreshes (a few minutes)." />
      {!hasDb() && <Notice>Set DATABASE_URL to manage users.</Notice>}
      <Card flush>
        {rows.length === 0 ? (
          <EmptyState title="No users yet" body="People appear here once they sign up." />
        ) : (
          <DataTable head={[{ label: "User" }, { label: "Joined" }, { label: "Role" }, { label: "", align: "right" }]}>
            {rows.map((u) => (
              <tr key={u.id} className="transition hover:bg-cloud">
                <td className={`${td} break-words`}>
                  <span className="font-medium">{u.name}</span>
                  {u.id === me.id && <span className="text-mute"> (you)</span>}
                  <br />
                  <span className="text-mute">{u.email}{u.verified ? "" : " · unverified"}</span>
                </td>
                <td className={`${td} whitespace-nowrap text-mute`}>{u.createdAt.toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })}</td>
                <td className={td}><Pill tone={u.role === "admin" ? "neutral" : "outline"} className="capitalize">{u.role}</Pill></td>
                <td className={`${td} text-right`}>
                  {u.role === "admin" ? (
                    u.id !== me.id && <ActionForm action={removeAdmin.bind(null, u.id)} submit="Remove admin" confirmText={`Remove admin access for ${u.email}?`} className="flex justify-end" />
                  ) : (
                    <ActionForm action={makeAdmin.bind(null, u.id)} submit="Make admin" confirmText={`Give ${u.email} full admin access?`} className="flex justify-end" />
                  )}
                </td>
              </tr>
            ))}
          </DataTable>
        )}
      </Card>
    </>
  );
}
