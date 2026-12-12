import type { RatingSummary } from "@/types/api";

/** Share of `total`, 0–100 with one decimal (the backend rounds option shares the same way). */
export const percentOf = (count: number, total: number) =>
  total ? Math.round((count * 1000) / total) / 10 : 0;

/** One bar per score, highest first, as a share of the people who answered. */
export function ratingBars({ distribution, answered }: RatingSummary) {
  return Object.entries(distribution)
    .map(([score, count]) => ({ score: Number(score), count, percent: percentOf(count, answered) }))
    .sort((a, b) => b.score - a.score);
}
