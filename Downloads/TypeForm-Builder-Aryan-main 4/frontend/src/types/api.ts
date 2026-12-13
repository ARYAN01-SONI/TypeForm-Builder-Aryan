/** Friendly aliases for the generated OpenAPI types. */
import type { components } from "./api.generated";

type Schemas = components["schemas"];

export type QuestionType = Schemas["QuestionType"];
export type QuestionOut = Schemas["QuestionOut"];
export type QuestionUpdate = Schemas["QuestionUpdate"];
export type OptionOut = Schemas["OptionOut"];
export type FormDetail = Schemas["FormDetail"];
export type FormListItem = Schemas["FormListItem"];
export type FormSummary = Schemas["FormSummary"];
export type QuestionSummary = FormSummary["questions"][number];
export type ChoiceSummary = Schemas["ChoiceSummary"];
export type RatingSummary = Schemas["RatingSummary"];
export type NumberSummary = Schemas["NumberSummary"];
export type YesNoSummary = Schemas["YesNoSummary"];
export type TextSummary = Schemas["TextSummary"];
export type ResponsePage = Schemas["ResponsePage"];
export type ResponseOut = Schemas["ResponseOut"];
export type AnswerOut = Schemas["AnswerOut"];
export type ResultColumn = Schemas["ResultColumn"];
export type ErrorDetail = Schemas["ErrorDetail"];
export type ErrorResponse = Schemas["ErrorResponse"];
export type QuestionCreate = Schemas["QuestionCreate"];
export type PublicForm = Schemas["PublicForm"];
export type AnswerIn = Schemas["AnswerIn"];
export type FormUpdate = Schemas["FormUpdate"];
export type Theme = Schemas["Theme"];
export type WelcomeScreenText = Schemas["WelcomeScreen"];
export type ThankYouScreenText = Schemas["ThankYouScreen"];
export type LogicRule = Schemas["LogicRuleOut"];
export type LogicRuleIn = Schemas["LogicRuleIn"];
export type LogicOp = Schemas["LogicOp"];
