import { desc, eq, sql } from "drizzle-orm";
import Image from "next/image";
import Link from "next/link";
import { StatusPill } from "@/components/account/StatusPill";
import { Card, EmptyState, Notice, PageHeader } from "@/components/admin/ui/layout";
import { getDb, hasDb } from "@/db";
import { orderItems, orders, products } from "@/db/schema";
import { expireStalePending } from "@/lib/orders";
import { getInventory } from "@/lib/products";
import { requireAdmin } from "@/lib/session";
import { stockStatus } from "@/lib/stock";
import { formatNaira } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  await requireAdmin("/admin");
  let stats = { revenue: 0, orders: 0, paid: 0, pending: 0, oversold: 0 };
  let inventory: Awaited<ReturnType<typeof getInventory>> = [];
  let latest: {
    id: string;
    orderId: string;
    name: string;
    size: string;
    color: string;
    qty: number;
    unitPriceKobo: number;
    image: string | undefined;
    status: (typeof orders.$inferSelect)["status"];
  }[] = [];

  if (hasDb()) {
    await expireStalePending();
    const db = getDb();
    const [[o], inv, recent] = await Promise.all([
      db
        .select({
          orders: sql<number>`count(*)::int`,
          paid: sql<number>`count(*) filter (where ${orders.status} in ('paid','shipped','delivered'))::int`,
          pending: sql<number>`count(*) filter (where ${orders.status} = 'paid')::int`,
          oversold: sql<number>`count(*) filter (where ${orders.stockShortfall} and ${orders.status} in ('paid','shipped'))::int`,
          revenue: sql<number>`coalesce(sum(${orders.totalKobo}) filter (where ${orders.status} in ('paid','shipped','delivered')), 0)::float8`,
        })
        .from(orders),
      getInventory(),
      db
        .select({
          id: orderItems.id,
          orderId: orderItems.orderId,
          name: orderItems.name,
          size: orderItems.size,
          color: orderItems.color,
          qty: orderItems.qty,
          unitPriceKobo: orderItems.unitPriceKobo,
          images: products.images,
          status: orders.status,
        })
        .from(orderItems)
        .innerJoin(orders, eq(orders.id, orderItems.orderId))
        .innerJoin(products, eq(products.id, orderItems.productId))
        .orderBy(desc(orders.createdAt))
        .limit(6),
    ]);
    stats = { revenue: o.revenue, orders: o.orders, paid: o.paid, pending: o.pending, oversold: o.oversold };
    inventory = inv;
    latest = recent.map(({ images, ...r }) => ({ ...r, image: images[0] }));
  }

  const low = inventory.filter((p) => stockStatus(p.stock) === "low" && !p.archived).length;
  const out = inventory.filter((p) => stockStatus(p.stock) === "out" && !p.archived).length;

  const kpis = [
    { label: "Revenue (paid)", value: formatNaira(stats.revenue), href: "/admin/revenue" },
    { label: "Orders", value: String(stats.orders), href: "/admin/orders" },
    { label: "To ship", value: String(stats.pending), href: "/admin/orders?status=paid" },
    { label: "Low or sold out", value: String(low + out), href: "/admin/inventory" },
  ];

  const attention = [
    stats.pending > 0 && { text: `${stats.pending} paid order${stats.pending === 1 ? "" : "s"} waiting to ship`, href: "/admin/orders?status=paid" },
    stats.oversold > 0 && { text: `${stats.oversold} oversold order${stats.oversold === 1 ? "" : "s"}: stock didn't cover them`, href: "/admin/orders?status=paid" },
    out > 0 && { text: `${out} product${out === 1 ? "" : "s"} sold out`, href: "/admin/inventory?tab=out" },
    low > 0 && { text: `${low} product${low === 1 ? "" : "s"} running low`, href: "/admin/inventory?tab=low" },
  ].filter((a): a is { text: string; href: string } => Boolean(a));

  return (
    <>
      <PageHeader title="Dashboard" />
      {!hasDb() && <Notice>DATABASE_URL isn&apos;t set, so figures are zero and the storefront is using the demo catalogue.</Notice>}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map((k) => (
          <Link key={k.label} href={k.href} className="rounded-xl border border-hairline-soft bg-white p-4 transition hover:border-ink lg:p-5">
            <p className="text-fs-14 text-mute">{k.label}</p>
            <p className="mt-2 text-fs-20 font-medium leading-tight md:text-fs-24">{k.value}</p>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <Card title="Needs attention">
          {attention.length === 0 ? (
            <p className="text-fs-14 text-mute">Nothing needs attention.</p>
          ) : (
            <ul className="divide-y divide-hairline-soft">
              {attention.map((a) => (
                <li key={a.text}>
                  <Link href={a.href} className="flex items-center justify-between gap-3 py-3 text-fs-14 transition hover:text-mute">
                    {a.text}
                    <span aria-hidden>→</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Latest items" flush actions={<Link href="/admin/orders" className="text-fs-14 font-medium underline underline-offset-4">View all orders</Link>}>
          {latest.length === 0 ? (
            <EmptyState title="No items yet" body="Items appear here as soon as customers check out." />
          ) : (
            <ul className="divide-y divide-hairline-soft">
              {latest.map((i) => (
                <li key={i.id}>
                  <Link href={`/admin/orders/${i.orderId}`} className="flex items-center gap-3 px-4 py-3 transition hover:bg-cloud">
                    <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-cloud">
                      {i.image && <Image src={i.image} alt="" fill sizes="56px" className="object-cover" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{i.name}</p>
                      <p className="truncate text-fs-14 text-mute">
                        {[i.size && `Size ${i.size}`, i.color, `Qty ${i.qty}`].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span className="text-fs-14 font-medium tabular-nums">{formatNaira(i.unitPriceKobo * i.qty)}</span>
                      <StatusPill status={i.status} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
