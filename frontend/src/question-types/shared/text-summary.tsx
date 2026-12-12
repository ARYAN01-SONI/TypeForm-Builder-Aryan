import type { TextSummary } from "@/types/api";
import type { SummaryProps } from "../types";

export function TextSummaryView({ summary }: SummaryProps<TextSummary>) {
  return (
    <>
      <h4 className="text-xs font-medium tracking-wide text-ink-subtle uppercase">
        Latest answers
      </h4>
      <ul className="mt-2 divide-y divide-line">
        {summary.latest.map((text, i) => (
          <li key={i} className="py-2.5 text-sm break-words whitespace-pre-wrap">
            {text}
          </li>
        ))}
      </ul>
    </>
  );
}
