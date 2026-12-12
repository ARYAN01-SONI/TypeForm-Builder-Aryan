import type { ReactNode } from "react";

export interface SummaryBar {
  key: string;
  label: ReactNode;
  count: number;
  /** 0–100. */
  percent: number;
}

/** Horizontal bars with each row's share and count. */
export function SummaryBars({ bars }: { bars: SummaryBar[] }) {
  return (
    <ul className="space-y-4">
      {bars.map(({ key, label, count, percent }) => (
        <li key={key}>
          <div className="mb-1.5 flex items-baseline justify-between gap-4 text-sm">
            <span className="min-w-0 break-words">{label}</span>
            <span className="shrink-0 text-ink-muted tabular-nums">
              <span className="font-semibold text-ink">{percent}%</span> · {count}
            </span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-canvas">
            <div className="h-full rounded-full bg-answer" style={{ width: `${percent}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
