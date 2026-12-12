import { getQuestionType } from "@/question-types/registry";
import type { AnswerOut, ResultColumn } from "@/types/api";

/** An answer as text, via the registry; choices use the labels saved with the answer. */
export function formatAnswer(column: ResultColumn, answer: AnswerOut | undefined) {
  if (answer?.value == null) return "";
  return getQuestionType(column.type).formatAnswer(answer.value, {
    properties: column.properties,
    options: answer.selected_options ?? [],
  });
}

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

export const formatDate = (iso: string | null) => (iso ? dateFormat.format(new Date(iso)) : "");

/** Question numbers as in the builder; soft-deleted questions have none. */
export function questionNumbers(questions: { question_id: string; deleted: boolean }[]) {
  const active = questions.filter((q) => !q.deleted);
  return new Map(active.map((q, i) => [q.question_id, i + 1]));
}
