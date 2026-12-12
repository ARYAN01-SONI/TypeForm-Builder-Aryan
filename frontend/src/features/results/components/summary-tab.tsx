import { TypeBadge } from "@/components/common/type-badge";
import { getQuestionType } from "@/question-types/registry";
import type { FormSummary, QuestionSummary } from "@/types/api";
import { questionNumbers } from "../format";

export function SummaryTab({ summary }: { summary: FormSummary }) {
  const numbers = questionNumbers(summary.questions);
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {summary.questions.map((question) => (
        <QuestionCard
          key={question.question_id}
          question={question}
          number={numbers.get(question.question_id)}
          total={summary.total_responses}
        />
      ))}
    </div>
  );
}

function QuestionCard({
  question,
  number,
  total,
}: {
  question: QuestionSummary;
  number?: number;
  total: number;
}) {
  const { SummaryView } = getQuestionType(question.type);
  return (
    <section className="rounded-xl border border-line bg-panel p-6 sm:p-8">
      <header className="flex items-start gap-3">
        <TypeBadge type={question.type} number={number} />
        <div className="min-w-0">
          <h2 className="font-semibold break-words">
            {question.title}
            {question.deleted && <span className="font-normal text-ink-subtle"> (deleted)</span>}
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            {question.answered} out of {total} {total === 1 ? "person" : "people"} answered this
            question
          </p>
        </div>
      </header>
      <div className="mt-6">
        {question.answered ? (
          <SummaryView summary={question} />
        ) : (
          <p className="text-sm text-ink-subtle">No answers yet.</p>
        )}
      </div>
    </section>
  );
}
