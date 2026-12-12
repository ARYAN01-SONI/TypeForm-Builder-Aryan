import type { RatingSummary } from "@/types/api";
import { SummaryBars } from "../shared/summary-bars";
import type { SummaryProps } from "../types";
import { ratingBars } from "./distribution";
import { SHAPES } from "./schema";

export function RatingSummaryView({ summary }: SummaryProps<RatingSummary>) {
  const Icon = SHAPES[summary.shape];
  return (
    <div className="flex flex-col gap-8 sm:flex-row">
      <div className="shrink-0">
        <p className="flex items-center gap-2 text-4xl font-semibold tabular-nums">
          <Icon className="size-8 fill-answer text-answer" strokeWidth={1.25} aria-hidden />
          {summary.average?.toFixed(1) ?? "–"}
          <span className="text-xl font-normal text-ink-muted">/ {summary.steps}</span>
        </p>
        <p className="mt-1 text-sm text-ink-muted">Average rating</p>
      </div>
      <div className="flex-1">
        <SummaryBars
          bars={ratingBars(summary).map(({ score, count, percent }) => ({
            key: String(score),
            label: (
              <span className="inline-flex items-center gap-1">
                {score} <Icon className="size-3.5" aria-label={summary.shape} />
              </span>
            ),
            count,
            percent,
          }))}
        />
      </div>
    </div>
  );
}
