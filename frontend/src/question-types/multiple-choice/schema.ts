import { choiceSchema } from "../shared/choice";
import type { Question } from "../types";

export interface MultipleChoiceProperties {
  allow_multiple: boolean;
}

export const schema = (q: Question<MultipleChoiceProperties>) =>
  choiceSchema(q, q.properties.allow_multiple);
