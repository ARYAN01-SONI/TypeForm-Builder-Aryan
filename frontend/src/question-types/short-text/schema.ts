import { answer, text } from "../shared/validation";
import type { Question } from "../types";

export const SHORT_TEXT_MAX = 1000;

export interface ShortTextProperties {
  max_length: number | null;
}

export const schema = (q: Question<ShortTextProperties>) =>
  answer(q.required, text(q.properties.max_length ?? SHORT_TEXT_MAX));
