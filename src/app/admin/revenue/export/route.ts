import { bucketLabel, fillBuckets, getRevenue, isPeriod, koboToNaira, lagosDate } from "@/lib/revenue";
import { requireAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";

/** CSV of exactly what the Revenue page shows for `?period=` (oldest first). Numbers only, so no formula-injection risk. */
export async function GET(req: Request) {
  await requireAdmin("/admin/revenue");
  const p = new URL(req.url).searchParams.get("period");
  const period = isPeriod(p) ? p : "daily";
  const rows = fillBuckets(period, await getRevenue(period));
  const lines = [
    "period,starts,orders,goods_naira,delivery_naira,total_naira",
    ...rows.map((r) => [`"${bucketLabel(period, r.key)}"`, r.key, r.orders, koboToNaira(r.goodsKobo), koboToNaira(r.deliveryKobo), koboToNaira(r.totalKobo)].join(",")),
  ];
  return new Response(lines.join("\n") + "\n", {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="bueno-revenue-${period}-${lagosDate(new Date())}.csv"`,
      "cache-control": "no-store",
    },
  });
}
