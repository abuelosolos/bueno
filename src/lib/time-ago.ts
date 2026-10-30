const UNITS: [limit: number, size: number, label: string][] = [
  [60, 1, "second"],
  [3600, 60, "minute"],
  [86400, 3600, "hour"],
  [604800, 86400, "day"],
  [2629800, 604800, "week"],
  [31557600, 2629800, "month"],
];

/** "2 days ago". Anything under a minute reads "Just now". */
export function timeAgo(date: Date | string, now = new Date()) {
  const seconds = Math.max(0, (now.getTime() - new Date(date).getTime()) / 1000);
  if (seconds < 60) return "Just now";
  for (const [limit, size, label] of UNITS) {
    if (seconds < limit) {
      const n = Math.floor(seconds / size);
      return `${n} ${label}${n === 1 ? "" : "s"} ago`;
    }
  }
  const years = Math.floor(seconds / 31557600);
  return `${years} year${years === 1 ? "" : "s"} ago`;
}
