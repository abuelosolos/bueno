import { describe, expect, it } from "vitest";
import { addBuckets, bucketLabel, bucketStart, fillBuckets, koboToNaira, lagosDate, summarise, type RevenueRow } from "./revenue";

const row = (key: string, totalKobo: number, orders = 1): RevenueRow => ({ key, orders, goodsKobo: totalKobo - 100, deliveryKobo: 100, totalKobo });

describe("koboToNaira", () => {
  it("formats without float error", () => {
    expect(koboToNaira(12345)).toBe("123.45");
    expect(koboToNaira(5)).toBe("0.05");
    expect(koboToNaira(5000)).toBe("50.00");
    expect(koboToNaira(0)).toBe("0.00");
  });
});

describe("buckets", () => {
  it("starts weeks on Monday", () => {
    expect(bucketStart("weekly", "2026-11-01")).toBe("2026-10-26"); // a Sunday
    expect(bucketStart("weekly", "2026-11-02")).toBe("2026-11-02"); // a Monday
  });
  it("starts months and years on the 1st", () => {
    expect(bucketStart("monthly", "2026-11-18")).toBe("2026-11-01");
    expect(bucketStart("yearly", "2026-11-18")).toBe("2026-01-01");
  });
  it("adds buckets across month and year edges", () => {
    expect(addBuckets("daily", "2026-12-31", 1)).toBe("2027-01-01");
    expect(addBuckets("monthly", "2026-11-01", -11)).toBe("2025-12-01");
    expect(addBuckets("weekly", "2026-11-02", -1)).toBe("2026-10-26");
  });
  it("uses the Lagos date, an hour ahead of UTC", () => {
    expect(lagosDate(new Date("2026-11-01T23:30:00Z"))).toBe("2026-11-02");
    expect(lagosDate(new Date("2026-11-01T22:30:00Z"))).toBe("2026-11-01");
  });
});

describe("fillBuckets", () => {
  const now = new Date("2026-11-10T12:00:00Z");
  it("fills a 30-day window with zero days", () => {
    const out = fillBuckets("daily", [row("2026-11-03", 5000)], now);
    expect(out).toHaveLength(30);
    expect(out.at(-1)!.key).toBe("2026-11-10");
    expect(out.find((r) => r.key === "2026-11-03")!.totalKobo).toBe(5000);
    expect(out.find((r) => r.key === "2026-11-04")!.totalKobo).toBe(0);
  });
  it("gives 12 weeks and 12 months", () => {
    expect(fillBuckets("weekly", [], now)).toHaveLength(12);
    expect(fillBuckets("monthly", [], now)).toHaveLength(12);
  });
  it("shows yearly from the first year with sales", () => {
    const out = fillBuckets("yearly", [row("2024-01-01", 1000)], now);
    expect(out.map((r) => r.key)).toEqual(["2024-01-01", "2025-01-01", "2026-01-01"]);
    expect(fillBuckets("yearly", [], now).map((r) => r.key)).toEqual(["2026-01-01"]);
  });
});

describe("labels and summary", () => {
  it("labels buckets", () => {
    expect(bucketLabel("daily", "2026-11-03")).toBe("Tue 3 Nov");
    expect(bucketLabel("weekly", "2026-11-02")).toBe("Week of 2 Nov");
    expect(bucketLabel("monthly", "2026-11-01")).toBe("Nov 2026");
    expect(bucketLabel("yearly", "2026-01-01")).toBe("2026");
  });
  it("summarises totals, average and best bucket", () => {
    const s = summarise([row("2026-11-01", 3000, 2), row("2026-11-02", 9000, 1), row("2026-11-03", 0, 0)]);
    expect(s).toMatchObject({ totalKobo: 12000, orders: 3, averageKobo: 4000 });
    expect(s.best?.key).toBe("2026-11-02");
    expect(summarise([]).best).toBeNull();
  });
});
