import type { ChoiceSummary } from "@/types/api";
import type { SummaryProps } from "../types";
import { SummaryBars } from "./summary-bars";

export function ChoiceSummaryView({ summary }: SummaryProps<ChoiceSummary>) {
  return (
    <SummaryBars
      bars={summary.options.map((o) => ({
        key: o.option_id,
        label: o.deleted ? `${o.label} (deleted)` : o.label,
        count: o.count,
        percent: o.percent,
      }))}
    />
  );
}
