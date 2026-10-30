import { and, desc, eq, ilike, inArray, or, sql, type SQL } from "drizzle-orm";
import Image from "next/image";
import Link from "next/link";
import { StatusPill } from "@/components/account/StatusPill";
import { Card, EmptyState, FilterTabs, Notice, PageHeader, Pagination, Toolbar } from "@/components/admin/ui/layout";
import { Pill } from "@/components/account/StatusPill";
import { getDb, hasDb } from "@/db";
import { orderItems, orders, orderStatus, products } from "@/db/schema";
import { expireStalePending } from "@/lib/orders";
import { requireAdmin } from "@/lib/session";
import { formatNaira } from "@/lib/utils";

export const dynamic = "force-dynamic";

const FILTERS = ["all", ...orderStatus.enumValues] as const;
const PAGE_SIZE = 20;

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string }> }) {
  await requireAdmin("/admin/orders");
  const sp = await searchParams;
  const filter = FILTERS.find((f) => f === sp.status) ?? "all";
  const q = (sp.q ?? "").trim().slice(0, 80);
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);

  let rows: (typeof orders.$inferSelect)[] = [];
  const itemsByOrder = new Map<string, { id: string; name: string; size: string; color: string; qty: number; image: string | undefined }[]>();
  let total = 0;
  const counts: Record<string, number> = {};

  if (hasDb()) {
    await expireStalePending();
    const db = getDb();
    const like = `%${q.replace(/[%_\\]/g, "\\$&")}%`;
    const search: SQL | undefined = q
      ? or(ilike(orders.reference, like), ilike(orders.email, like), sql`${orders.shipping}->>'fullName' ilike ${like}`)
      : undefined;
    const where = and(filter === "all" ? undefined : eq(orders.status, filter), search);
    const [list, [{ n }], grouped] = await Promise.all([
      db.select().from(orders).where(where).orderBy(desc(orders.createdAt)).limit(PAGE_SIZE).offset((page - 1) * PAGE_SIZE),
      db.select({ n: sql<number>`count(*)::int` }).from(orders).where(where),
      db.select({ status: orders.status, n: sql<number>`count(*)::int` }).from(orders).where(search).groupBy(orders.status),
    ]);
    rows = list;
    if (list.length > 0) {
      const items = await db
        .select({ id: orderItems.id, orderId: orderItems.orderId, name: orderItems.name, size: orderItems.size, color: orderItems.color, qty: orderItems.qty, images: products.images })
        .from(orderItems)
        .innerJoin(products, eq(products.id, orderItems.productId))
        .where(inArray(orderItems.orderId, list.map((o) => o.id)));
      for (const { orderId, images, ...it } of items) {
        const arr = itemsByOrder.get(orderId) ?? [];
        arr.push({ ...it, image: images[0] });
        itemsByOrder.set(orderId, arr);
      }
    }
    total = n;
    for (const g of grouped) counts[g.status] = g.n;
  }
  const all = Object.values(counts).reduce((a, b) => a + b, 0);
  const href = (params: { status?: string; page?: number }) => {
    const u = new URLSearchParams();
    if ((params.status ?? filter) !== "all") u.set("status", params.status ?? filter);
    if (q) u.set("q", q);
    if (params.page && params.page > 1) u.set("page", String(params.page));
    const s = u.toString();
    return `/admin/orders${s ? `?${s}` : ""}`;
  };

  return (
    <>
      <PageHeader title="Orders" />
      {!hasDb() && <Notice>Set DATABASE_URL to see orders.</Notice>}
      <div className="mb-4 space-y-4">
        <FilterTabs tabs={FILTERS.map((f) => ({ label: f, href: href({ status: f }), active: f === filter, count: f === "all" ? all : (counts[f] ?? 0) }))} />
        <Toolbar action="/admin/orders" q={q} placeholder="Search reference, email or name" hidden={{ status: filter === "all" ? undefined : filter }} count={`${total} order${total === 1 ? "" : "s"}`} />
      </div>
      <Card flush>
        {rows.length === 0 ? (
          <EmptyState title={q ? "No orders match your search" : "No orders here"} body={q ? "Try a different reference, email or name." : "Orders appear as customers check out."} />
        ) : (
          <ul className="divide-y divide-hairline-soft">
            {rows.map((o) => (
              <li key={o.id}>
                <Link href={`/admin/orders/${o.id}`} className="flex flex-col gap-3 px-4 py-3 transition hover:bg-cloud md:flex-row md:items-center md:gap-6">
                  <ul className="min-w-0 flex-1 space-y-2">
                    {(itemsByOrder.get(o.id) ?? []).map((i) => (
                      <li key={i.id} className="flex items-center gap-3">
                        <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-cloud">
                          {i.image && <Image src={i.image} alt="" fill sizes="56px" className="object-cover" />}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-medium">{i.name}</p>
                          <p className="truncate text-fs-14 text-mute">
                            {[i.size && `Size ${i.size}`, i.color, `Qty ${i.qty}`].filter(Boolean).join(" · ")}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                  <div className="flex items-center justify-between gap-4 md:w-72 md:shrink-0">
                    <div className="min-w-0 text-fs-14">
                      <p className="font-medium">{o.reference.slice(-8).toUpperCase()}</p>
                      <p className="truncate">{o.shipping.fullName}</p>
                      <p className="text-mute">
                        {o.createdAt.toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })} · {o.shipping.state}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span className="text-fs-14 font-medium tabular-nums">{formatNaira(o.totalKobo)}</span>
                      <StatusPill status={o.status} />
                      {o.stockShortfall && <Pill tone="outline">Oversold</Pill>}
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Pagination page={page} pages={Math.ceil(total / PAGE_SIZE)} href={(p) => href({ page: p })} />
      </Card>
    </>
  );
}
