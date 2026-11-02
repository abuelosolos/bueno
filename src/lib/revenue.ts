import { sql } from "drizzle-orm";
import { getDb, hasDb } from "@/db";

/**
 * Revenue = paid, shipped and delivered orders (delivery fee included), counted on the day they were paid
 * and bucketed in Lagos time (UTC+1, no daylight saving). Cancelled, failed and pending orders never count.
 * This is the only place revenue is computed; the admin page and the CSV both read it.
 */
export type Period = "daily" | "weekly" | "monthly" | "yearly";
export const PERIODS: Period[] = ["daily", "weekly", "monthly", "yearly"];
export const isPeriod = (v: unknown): v is Period => PERIODS.includes(v as Period);

export type RevenueRow = {
  /** First day of the bucket, `YYYY-MM-DD` (Lagos date). */
  key: string;
  orders: number;
  goodsKobo: number;
  deliveryKobo: number;
  totalKobo: number;
};

const WINDOW: Record<Period, { unit: string; back: number }> = {
  daily: { unit: "day", back: 29 }, // last 30 days
  weekly: { unit: "week", back: 11 }, // last 12 weeks, Monday start
  monthly: { unit: "month", back: 11 }, // last 12 months
  yearly: { unit: "year", back: 9 }, // up to 10 years
};

const LAGOS_OFFSET_MS = 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Today's date in Lagos as `YYYY-MM-DD`. */
export const lagosDate = (now: Date) => new Date(now.getTime() + LAGOS_OFFSET_MS).toISOString().slice(0, 10);

const toUtc = (key: string) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y!, m! - 1, d!));
};
const toKey = (d: Date) => d.toISOString().slice(0, 10);

/** First day of the bucket that contains `key`. Weeks start on Monday. */
export function bucketStart(period: Period, key: string): string {
  const d = toUtc(key);
  if (period === "weekly") return toKey(new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * DAY_MS));
  if (period === "monthly") return toKey(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)));
  if (period === "yearly") return toKey(new Date(Date.UTC(d.getUTCFullYear(), 0, 1)));
  return key;
}

/** The bucket start `n` buckets after (or before, if negative) `key`. */
export function addBuckets(period: Period, key: string, n: number): string {
  const d = toUtc(key);
  if (period === "daily") return toKey(new Date(d.getTime() + n * DAY_MS));
  if (period === "weekly") return toKey(new Date(d.getTime() + n * 7 * DAY_MS));
  if (period === "monthly") return toKey(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1)));
  return toKey(new Date(Date.UTC(d.getUTCFullYear() + n, 0, 1)));
}

/** Every bucket in the window (oldest first), with zero rows where nothing was sold. */
export function fillBuckets(period: Period, rows: RevenueRow[], now = new Date()): RevenueRow[] {
  const current = bucketStart(period, lagosDate(now));
  let first = addBuckets(period, current, -WINDOW[period].back);
  if (period === "yearly" && rows.length) {
    // show from the first year with sales, but never more than the window
    const oldest = rows.map((r) => r.key).sort()[0]!;
    first = oldest > first ? oldest : first;
  } else if (period === "yearly") first = current;
  const byKey = new Map(rows.map((r) => [r.key, r]));
  const out: RevenueRow[] = [];
  for (let k = first; k <= current; k = addBuckets(period, k, 1)) {
    out.push(byKey.get(k) ?? { key: k, orders: 0, goodsKobo: 0, deliveryKobo: 0, totalKobo: 0 });
  }
  return out;
}

const fmt = (opts: Intl.DateTimeFormatOptions, key: string) => new Intl.DateTimeFormat("en-GB", { ...opts, timeZone: "UTC" }).format(toUtc(key));

export function bucketLabel(period: Period, key: string): string {
  if (period === "daily") return fmt({ weekday: "short", day: "numeric", month: "short" }, key);
  if (period === "weekly") return `Week of ${fmt({ day: "numeric", month: "short" }, key)}`;
  if (period === "monthly") return fmt({ month: "short", year: "numeric" }, key);
  return key.slice(0, 4);
}

/** Naira with two decimals from integer kobo, without floating point (`12345` -> `123.45`). */
export function koboToNaira(kobo: number): string {
  const k = Math.round(kobo);
  const sign = k < 0 ? "-" : "";
  const abs = Math.abs(k);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
}

export function summarise(rows: RevenueRow[]) {
  const totalKobo = rows.reduce((n, r) => n + r.totalKobo, 0);
  const orders = rows.reduce((n, r) => n + r.orders, 0);
  const best = rows.reduce<RevenueRow | null>((b, r) => (r.totalKobo > (b?.totalKobo ?? 0) ? r : b), null);
  return { totalKobo, orders, averageKobo: orders ? Math.round(totalKobo / orders) : 0, best };
}

/** Raw (unfilled) buckets for the period's window, oldest first. Empty without a database. */
export async function getRevenue(period: Period): Promise<RevenueRow[]> {
  if (!hasDb()) return [];
  const { unit, back } = WINDOW[period];
  const u = sql.raw(`'${unit}'`); // from the fixed map above, never user input
  const ago = sql.raw(`interval '${back} ${unit}s'`);
  // timestamps are stored in UTC: read them as UTC, shift to Lagos, then cut to the bucket
  const res = await getDb().execute<{ bucket: string; orders: number; goods: number; delivery: number; total: number }>(sql`
    select to_char(b, 'YYYY-MM-DD') as bucket,
           count(*)::int as orders,
           coalesce(sum(total_kobo - shipping_fee_kobo), 0)::float8 as goods,
           coalesce(sum(shipping_fee_kobo), 0)::float8 as delivery,
           coalesce(sum(total_kobo), 0)::float8 as total
    from (
      select total_kobo, shipping_fee_kobo,
             date_trunc(${u}, (coalesce(paid_at, created_at) at time zone 'UTC') at time zone 'Africa/Lagos') as b
      from orders
      where status in ('paid', 'shipped', 'delivered')
    ) o
    where b >= date_trunc(${u}, now() at time zone 'Africa/Lagos') - ${ago}
    group by b
    order by b
  `);
  return res.rows.map((r) => ({ key: r.bucket, orders: r.orders, goodsKobo: r.goods, deliveryKobo: r.delivery, totalKobo: r.total }));
}
