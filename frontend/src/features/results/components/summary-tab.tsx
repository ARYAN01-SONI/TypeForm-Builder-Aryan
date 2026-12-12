import { TypeBadge } from "@/components/common/type-badge";
import { getCreatorParts } from "@/question-types/creator-registry";
import type { FormSummary, QuestionSummary } from "@/types/api";
import { formatDuration, questionNumbers } from "../format";

export function SummaryTab({
  summary,
  onShowResponses,
}: {
  summary: FormSummary;
  onShowResponses: () => void;
}) {
  const numbers = questionNumbers(summary.questions);
  const metrics = [
    ["Responses", summary.total_responses.toLocaleString()],
    [
      "Avg. time to complete",
      summary.average_seconds == null ? "–" : formatDuration(summary.average_seconds),
    ],
  ];
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <dl className="grid grid-cols-2 divide-x divide-line rounded-xl border border-line bg-panel py-5">
        {metrics.map(([label, value]) => (
          <div key={label} className="px-6">
            <dt className="text-sm text-ink-muted">{label}</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {summary.questions.map((question) => (
        <QuestionCard
          key={question.question_id}
          question={question}
          number={numbers.get(question.question_id)}
          total={summary.total_responses}
          onShowResponses={onShowResponses}
        />
      ))}
    </div>
  );
}

function QuestionCard({
  question,
  number,
  total,
  onShowResponses,
}: {
  question: QuestionSummary;
  number?: number;
  total: number;
  onShowResponses: () => void;
}) {
  const { SummaryView } = getCreatorParts(question.type);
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
          <SummaryView summary={question} onShowResponses={onShowResponses} />
        ) : (
          <p className="text-sm text-ink-subtle">No answers yet.</p>
        )}
      </div>
    </section>
  );
}
