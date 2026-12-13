import { z } from "zod";
import { answer, messages } from "./validation";
import type { AnswerContext, Question } from "../types";

/** Option IDs must belong to the question; single-select allows exactly one. */
export function choiceSchema(q: Question<unknown>, multiple: boolean) {
  const ids = new Set(q.options.map((o) => o.id));
  const selection = z
    .array(z.string())
    .refine((v) => v.every((id) => ids.has(id)), messages.option)
    .refine((v) => multiple || v.length <= 1, messages.oneOption);
  return answer(q.required, selection, messages.select);
}

export function formatChoices(value: string[], q: AnswerContext<unknown>) {
  const labels = new Map(q.options.map((o) => [o.id, o.label]));
  return value.map((id) => labels.get(id) ?? "(deleted option)").join(", ");
}
