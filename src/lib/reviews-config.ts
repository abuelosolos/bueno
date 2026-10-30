/** Pure review helpers (no database), shared by the server code and tests. */

/** "Maybe later" hides the review prompt for this long. */
export const SNOOZE_HOURS = 24;

export const snoozeUntil = (now = new Date()) => new Date(now.getTime() + SNOOZE_HOURS * 3600_000);

export const isSnoozed = (until: Date | null | undefined, now = new Date()) => !!until && until.getTime() > now.getTime();

export function summarize(ratings: number[]) {
  if (ratings.length === 0) return { average: 0, count: 0 };
  const sum = ratings.reduce((a, b) => a + b, 0);
  return { average: Math.round((sum / ratings.length) * 10) / 10, count: ratings.length };
}
