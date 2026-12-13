import type { NumberSummary } from "@/types/api";
import type { SummaryProps } from "../types";

const STATS = [
  ["Average", "average"],
  ["Minimum", "min"],
  ["Maximum", "max"],
] as const;

export function NumberSummaryView({ summary }: SummaryProps<NumberSummary>) {
  return (
    <dl className="grid grid-cols-3 gap-3">
      {STATS.map(([label, key]) => {
        const value = summary[key];
        return (
          <div key={key} className="rounded-lg bg-canvas px-4 py-3">
            <dt className="text-sm text-ink-muted">{label}</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums">
              {/* Averages always show one decimal, as on the rating card. */}
              {value == null ? "–" : key === "average" ? value.toFixed(1) : value.toLocaleString()}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
