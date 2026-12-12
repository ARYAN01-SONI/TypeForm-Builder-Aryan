import { choiceSchema } from "../shared/choice";
import type { Question } from "../types";

export interface DropdownProperties {
  alphabetical_order: boolean;
}

export const schema = (q: Question<DropdownProperties>) => choiceSchema(q, false);
