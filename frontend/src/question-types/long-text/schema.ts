import { answer, text } from "../shared/validation";
import type { Question } from "../types";

export const LONG_TEXT_MAX = 10_000;

export interface LongTextProperties {
  max_length: number | null;
}

export const schema = (q: Question<LongTextProperties>) =>
  answer(q.required, text(q.properties.max_length ?? LONG_TEXT_MAX));
