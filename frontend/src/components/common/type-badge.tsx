import { getQuestionType } from "@/question-types/registry";
import type { QuestionType } from "@/types/api";

/** The colour-coded type chip Typeform shows next to every question, with its number. */
export function TypeBadge({ type, number }: { type: QuestionType; number?: number }) {
  const { icon: Icon, color, label } = getQuestionType(type);
  return (
    <span
      style={{ backgroundColor: color }}
      title={label}
      className="inline-flex h-6 min-w-6 shrink-0 items-center justify-center gap-1 rounded px-1.5 text-xs font-semibold text-ink"
    >
      <Icon className="size-3.5" aria-hidden />
      {number}
    </span>
  );
}
