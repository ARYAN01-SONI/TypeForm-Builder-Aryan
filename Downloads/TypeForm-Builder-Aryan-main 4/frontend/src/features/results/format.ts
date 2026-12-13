import { getQuestionType } from "@/question-types/registry";
import type { AnswerOut, ResultColumn } from "@/types/api";

/** An answer as text, via the registry; choices use the labels saved with the answer. */
export function formatAnswer(column: ResultColumn, answer: AnswerOut | undefined) {
  if (answer?.value == null) return "";
  const options = (answer.selected_options ?? []).map((o) =>
    o.deleted ? { ...o, label: `${o.label} (deleted)` } : o,
  );
  return getQuestionType(column.type).formatAnswer(answer.value, {
    properties: column.properties,
    options,
  });
}

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

export const formatDate = (iso: string | null) => (iso ? dateFormat.format(new Date(iso)) : "");

/** Question numbers as in the builder; soft-deleted questions have none. */
export function questionNumbers(questions: { question_id: string; deleted: boolean }[]) {
  const active = questions.filter((q) => !q.deleted);
  return new Map(active.map((q, i) => [q.question_id, i + 1]));
}

/** Seconds as mm:ss, or h:mm:ss from an hour, like Typeform's "time to complete". */
export function formatDuration(seconds: number) {
  const total = Math.round(seconds);
  const pad = (n: number) => String(n).padStart(2, "0");
  const [h, m, s] = [Math.floor(total / 3600), Math.floor((total % 3600) / 60), total % 60];
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}
