/** Friendly aliases for the generated OpenAPI types. */
import type { components } from "./api.generated";

type Schemas = components["schemas"];

export type QuestionType = Schemas["QuestionType"];
export type QuestionOut = Schemas["QuestionOut"];
export type QuestionUpdate = Schemas["QuestionUpdate"];
export type OptionOut = Schemas["OptionOut"];
export type FormDetail = Schemas["FormDetail"];
export type FormListItem = Schemas["FormListItem"];
export type QuestionSummary = Schemas["FormSummary"]["questions"][number];
export type ErrorDetail = Schemas["ErrorDetail"];
export type ErrorResponse = Schemas["ErrorResponse"];
export type QuestionCreate = Schemas["QuestionCreate"];
