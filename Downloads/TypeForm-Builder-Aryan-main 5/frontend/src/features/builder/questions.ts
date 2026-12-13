import { arrayMove } from "@dnd-kit/sortable";
import { isDraftOption } from "@/question-types/shared/options";
import type { OptionOut, QuestionOut, QuestionUpdate } from "@/types/api";

/** A local edit to one question; autosaved as a PATCH with only these fields. */
export type QuestionEdit = Partial<
  Pick<QuestionOut, "title" | "description" | "required" | "properties" | "options">
>;

/** `properties` merge key by key, as the backend does; other fields: the later edit wins. */
export const mergeEdits = (earlier: QuestionEdit, later: QuestionEdit): QuestionEdit => ({
  ...earlier,
  ...later,
  ...(earlier.properties &&
    later.properties && { properties: { ...earlier.properties, ...later.properties } }),
});

export const applyEdit = (question: QuestionOut, edit: QuestionEdit): QuestionOut => ({
  ...question,
  ...edit,
  properties: { ...question.properties, ...edit.properties },
});

const renumber = (questions: QuestionOut[]) =>
  questions.map((q, position) => (q.position === position ? q : { ...q, position }));

export const insertAt = (questions: QuestionOut[], question: QuestionOut, index: number) =>
  renumber(questions.toSpliced(index, 0, question));

export const removeQuestion = (questions: QuestionOut[], id: string) =>
  renumber(questions.filter((q) => q.id !== id));

/** Moves `activeId` into `overId`'s place. Null when nothing moves. */
export function moveQuestion(questions: QuestionOut[], activeId: string, overId: string) {
  const from = questions.findIndex((q) => q.id === activeId);
  const to = questions.findIndex((q) => q.id === overId);
  if (from < 0 || to < 0 || from === to) return null;
  return renumber(arrayMove(questions, from, to));
}

/** Puts the questions back in `ids` order (a failed reorder); questions not listed go last. */
export function orderBy(questions: QuestionOut[], ids: string[]) {
  const rank = (q: QuestionOut) => {
    const index = ids.indexOf(q.id);
    return index < 0 ? ids.length : index;
  };
  return renumber(questions.toSorted((a, b) => rank(a) - rank(b)));
}

/**
 * The PATCH body for an edit. Draft option IDs become the real ID once the server has created
 * that option (from `realIds`), otherwise `null` so the server creates it.
 */
export function toUpdate(edit: QuestionEdit, realIds: Map<string, string>): QuestionUpdate {
  const { options, ...rest } = edit;
  if (!options) return rest;
  return {
    ...rest,
    options: options.map((o, index) => ({
      id: isDraftOption(o.id) ? (realIds.get(o.id) ?? null) : o.id,
      label: labelOrDefault(o.label, index),
    })),
  };
}

/** A blank choice is saved as "Choice N", the placeholder the builder shows for it. */
export const labelOrDefault = (label: string, index: number) =>
  label.trim() ? label : `Choice ${index + 1}`;

/** After a save, remember which real option each draft became (the server keeps array order). */
export function rememberOptionIds(
  sent: OptionOut[] | undefined,
  saved: OptionOut[],
  realIds: Map<string, string>,
) {
  sent?.forEach((option, index) => {
    const real = saved[index]?.id;
    if (isDraftOption(option.id) && real) realIds.set(option.id, real);
  });
}
