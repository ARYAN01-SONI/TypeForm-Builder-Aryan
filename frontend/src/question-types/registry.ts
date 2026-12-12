/**
 * The question-type registry (ADR-0005): look up `questionTypes[question.type]`
 * instead of switching on the type across the builder, respondent flow and results.
 */
import { dropdown } from "./dropdown";
import { email } from "./email";
import { longText } from "./long-text";
import { multipleChoice } from "./multiple-choice";
import { number } from "./number";
import { rating } from "./rating";
import { shortText } from "./short-text";
import type { QuestionType, QuestionTypeDefinition } from "./types";
import { yesNo } from "./yes-no";

export const questionTypes = {
  short_text: shortText,
  long_text: longText,
  email,
  number,
  multiple_choice: multipleChoice,
  dropdown,
  yes_no: yesNo,
  rating,
} satisfies Record<QuestionType, unknown>;

// Each entry has its own value/props/summary types; generic callers (builder canvas, respondent
// screen, results) handle them uniformly, which TypeScript can only express with `any`.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyQuestionTypeDefinition = QuestionTypeDefinition<any, any, any>;

export function getQuestionType(type: QuestionType): AnyQuestionTypeDefinition {
  return questionTypes[type];
}
