import { z } from "zod";
import { answer, messages } from "../shared/validation";
import type { Question } from "../types";

export type YesNoProperties = Record<string, never>;

export const schema = (q: Question<YesNoProperties>) =>
  answer(q.required, z.boolean({ error: "Please choose Yes or No." }), messages.select);
