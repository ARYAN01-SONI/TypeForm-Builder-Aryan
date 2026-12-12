import type { YesNoSummary } from "@/types/api";
import type { SummaryProps } from "../types";

export function YesNoSummaryView({ summary }: SummaryProps<YesNoSummary>) {
  const parts = [
    { label: "Yes", count: summary.yes, percent: summary.yes_percent, color: "bg-answer" },
    { label: "No", count: summary.no, percent: summary.no_percent, color: "bg-answer/25" },
  ];
  return (
    <>
      {/* flex-grow by count: the segments always fill the bar exactly. */}
      <div className="flex h-10 gap-0.5 overflow-hidden rounded-lg">
        {parts.map(({ label, count, color }) => (
          <div key={label} className={color} style={{ flex: `${count} 1 0` }} />
        ))}
      </div>
      <dl className="mt-3 flex justify-between text-sm">
        {parts.map(({ label, count, percent, color }) => (
          <div key={label} className="flex items-center gap-2">
            <span className={`size-2.5 rounded-full ${color}`} aria-hidden />
            <dt className="font-medium">{label}</dt>
            <dd className="text-ink-muted tabular-nums">
              <span className="font-semibold text-ink">{percent}%</span> · {count}
            </dd>
          </div>
        ))}
      </dl>
    </>
  );
}
