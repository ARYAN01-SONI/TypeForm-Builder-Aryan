import { describe, expect, it } from "vitest";
import type { RatingSummary } from "@/types/api";
import { percentOf, ratingBars } from "./distribution";

const summary = (distribution: Record<string, number>, answered: number): RatingSummary => ({
  question_id: "q",
  type: "rating",
  title: "Rate us",
  deleted: false,
  kind: "rating",
  steps: 10,
  shape: "star",
  average: null,
  answered,
  distribution,
});

describe("percentOf", () => {
  it("rounds to one decimal and is 0 when nobody answered", () => {
    expect(percentOf(1, 3)).toBe(33.3);
    expect(percentOf(2, 3)).toBe(66.7);
    expect(percentOf(0, 0)).toBe(0);
  });

  it("never shows 0% for some answers or 100% for not all of them", () => {
    expect(percentOf(1, 10_000)).toBe(0.1);
    expect(percentOf(9_999, 10_000)).toBe(99.9);
    expect(percentOf(4, 4)).toBe(100);
  });
});

describe("ratingBars", () => {
  it("lists scores highest first, numerically (10 above 9)", () => {
    const bars = ratingBars(summary({ "1": 1, "2": 0, "9": 1, "10": 2 }, 4));
    expect(bars.map((b) => b.score)).toEqual([10, 9, 2, 1]);
    expect(bars[0]).toEqual({ score: 10, count: 2, percent: 50 });
  });
});
