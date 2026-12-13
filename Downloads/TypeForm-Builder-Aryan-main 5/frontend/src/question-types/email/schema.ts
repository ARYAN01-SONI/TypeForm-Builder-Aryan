import { EMAIL_PATTERN, answer, messages, text } from "../shared/validation";
import type { Question } from "../types";

export const EMAIL_MAX = 254;

export type EmailProperties = Record<string, never>;

export const schema = (q: Question<EmailProperties>) =>
  answer(q.required, text(EMAIL_MAX).regex(EMAIL_PATTERN, messages.email));
