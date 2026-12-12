import { z } from "zod";
import { answer, messages } from "../shared/validation";
import type { Question } from "../types";

export interface NumberProperties {
  min: number | null;
  max: number | null;
}

export const schema = ({ required, properties: { min, max } }: Question<NumberProperties>) => {
  let number = z.number({ error: messages.number });
  if (min !== null) number = number.min(min, messages.min(min));
  if (max !== null) number = number.max(max, messages.max(max));
  return answer(required, number);
};
