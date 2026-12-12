import type { RatingSummary } from "@/types/api";

/**
 * Share of `total`, 0–100 with one decimal, like the backend's `percent()`: never 0 for a
 * non-zero count, never 100 for a partial one.
 */
export function percentOf(count: number, total: number) {
  if (!total) return 0;
  const value = Math.round((count * 1000) / total) / 10;
  if (count && value === 0) return 0.1;
  if (count < total && value === 100) return 99.9;
  return value;
}

/** One bar per score, highest first, as a share of the people who answered. */
export function ratingBars({ distribution, answered }: RatingSummary) {
  return Object.entries(distribution)
    .map(([score, count]) => ({ score: Number(score), count, percent: percentOf(count, answered) }))
    .sort((a, b) => b.score - a.score);
}
