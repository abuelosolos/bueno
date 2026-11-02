import { Card, DataTable, EmptyState, FilterTabs, Notice, PageHeader, ResponsiveTable, td } from "@/components/admin/ui/layout";
import { ButtonLink } from "@/components/ui/Button";
import { hasDb } from "@/db";
import { bucketLabel, fillBuckets, getRevenue, isPeriod, PERIODS, summarise, type RevenueRow } from "@/lib/revenue";
import { requireAdmin } from "@/lib/session";
import { formatNaira } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminRevenuePage({ searchParams }: { searchParams: Promise<{ period?: string }> }) {
  await requireAdmin("/admin/revenue");
  const { period: p } = await searchParams;
  const period = isPeriod(p) ? p : "daily";

  let rows: RevenueRow[] = [];
  let failed = false;
  if (hasDb()) {
    try {
      rows = fillBuckets(period, await getRevenue(period));
    } catch (err) {
      console.error("Revenue query failed", err);
      failed = true;
    }
  }
  const sum = summarise(rows);
  const max = Math.max(...rows.map((r) => r.totalKobo), 1);
  const newestFirst = [...rows].reverse();
  const unit = { daily: "30 days", weekly: "12 weeks", monthly: "12 months", yearly: "years" }[period];

  const kpis = [
    { label: `Revenue, last ${unit}`, value: formatNaira(sum.totalKobo) },
    { label: "Orders", value: String(sum.orders) },
    { label: "Average order", value: formatNaira(sum.averageKobo) },
    { label: "Best " + { daily: "day", weekly: "week", monthly: "month", yearly: "year" }[period], value: sum.best ? bucketLabel(period, sum.best.key) : "-" },
  ];

  return (
    <>
      <PageHeader
        title="Revenue"
        description="Paid, shipped and delivered orders, delivery fees included, counted on the day they were paid (Lagos time)."
        actions={
          <ButtonLink href={`/admin/revenue/export?period=${period}`} variant="outline" size="sm" prefetch={false}>
            Download CSV
          </ButtonLink>
        }
      />
      {!hasDb() && <Notice>DATABASE_URL isn&apos;t set, so there is no revenue to show.</Notice>}
      {failed && <Notice role="alert">Couldn&apos;t load revenue right now. Refresh to try again.</Notice>}

      <FilterTabs tabs={PERIODS.map((t) => ({ label: t, href: `/admin/revenue?period=${t}`, active: t === period }))} />

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-xl border border-hairline-soft bg-white p-4 lg:p-5">
            <p className="text-fs-14 text-mute">{k.label}</p>
            <p className="mt-2 text-fs-20 font-medium leading-tight md:text-fs-24">{k.value}</p>
          </div>
        ))}
      </div>

      <Card className="mt-6" title="Revenue over time" hint={`Highest bar: ${formatNaira(max === 1 ? 0 : max)}`}>
        <div role="img" aria-label={`Bar chart of ${period} revenue; the table below has the same figures.`} className="flex h-40 items-end gap-1 overflow-x-auto rounded-lg bg-cloud p-3">
          {rows.map((r) => (
            <div
              key={r.key}
              title={`${bucketLabel(period, r.key)}: ${formatNaira(r.totalKobo)}`}
              className="min-w-2 flex-1 rounded-t bg-ink"
              style={{ height: `${Math.max((r.totalKobo / max) * 100, r.totalKobo > 0 ? 3 : 0.5)}%` }}
            />
          ))}
        </div>
        {rows.length > 0 && (
          <div className="mt-2 flex justify-between text-fs-12 text-mute">
            <span>{bucketLabel(period, rows[0]!.key)}</span>
            <span>{bucketLabel(period, rows.at(-1)!.key)}</span>
          </div>
        )}
      </Card>

      <Card className="mt-6" title="Breakdown" flush>
        {sum.orders === 0 ? (
          <EmptyState title="No paid orders in this period" body="Revenue appears here once customers pay for orders." />
        ) : (
          <ResponsiveTable
            cards={newestFirst.map((r) => (
              <li key={r.key} className="flex items-start justify-between gap-3 px-4 py-3 text-fs-14">
                <div>
                  <p className="font-medium">{bucketLabel(period, r.key)}</p>
                  <p className="text-mute">{r.orders} order{r.orders === 1 ? "" : "s"}</p>
                </div>
                <p className="font-medium">{formatNaira(r.totalKobo)}</p>
              </li>
            ))}
          >
            <DataTable
              head={[
                { label: "Period" },
                { label: "Orders", align: "right" },
                { label: "Goods", align: "right" },
                { label: "Delivery", align: "right" },
                { label: "Total", align: "right" },
              ]}
            >
              {newestFirst.map((r) => (
                <tr key={r.key}>
                  <td className={`${td} font-medium`}>{bucketLabel(period, r.key)}</td>
                  <td className={`${td} text-right tabular-nums`}>{r.orders}</td>
                  <td className={`${td} text-right tabular-nums`}>{formatNaira(r.goodsKobo)}</td>
                  <td className={`${td} text-right tabular-nums`}>{formatNaira(r.deliveryKobo)}</td>
                  <td className={`${td} text-right font-medium tabular-nums`}>{formatNaira(r.totalKobo)}</td>
                </tr>
              ))}
            </DataTable>
          </ResponsiveTable>
        )}
      </Card>
    </>
  );
}
