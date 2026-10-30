import { describe, expect, it } from "vitest";
import { isSnoozed, snoozeUntil, SNOOZE_HOURS, summarize } from "./reviews-config";
import { reviewSchema } from "./validation";

describe("reviewSchema", () => {
  it("needs a 1-5 rating and 10+ characters", () => {
    expect(reviewSchema.safeParse({ rating: "5", body: "Really great shoes." }).success).toBe(true);
    expect(reviewSchema.safeParse({ rating: "0", body: "Really great shoes." }).success).toBe(false);
    expect(reviewSchema.safeParse({ rating: 6, body: "Really great shoes." }).success).toBe(false);
    expect(reviewSchema.safeParse({ rating: 4, body: "too short" }).success).toBe(false);
    expect(reviewSchema.safeParse({ rating: 4, body: "x".repeat(1001) }).success).toBe(false);
  });
});

describe("snooze", () => {
  const now = new Date("2026-10-30T10:00:00Z");
  it("hides the prompt until the snooze ends", () => {
    const until = snoozeUntil(now);
    expect(until.getTime() - now.getTime()).toBe(SNOOZE_HOURS * 3600_000);
    expect(isSnoozed(until, now)).toBe(true);
    expect(isSnoozed(until, new Date(until.getTime() + 1))).toBe(false);
    expect(isSnoozed(null, now)).toBe(false);
  });
});

describe("summarize", () => {
  it("averages to one decimal", () => {
    expect(summarize([5, 4, 4])).toEqual({ average: 4.3, count: 3 });
    expect(summarize([])).toEqual({ average: 0, count: 0 });
  });
});
