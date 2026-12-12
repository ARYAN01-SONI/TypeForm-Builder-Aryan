import { ListChecks } from "lucide-react";
import { formatChoices } from "../shared/choice";
import type { QuestionTypeDefinition } from "../types";
import { MultipleChoiceInput } from "./Input";
import { schema, type MultipleChoiceProperties } from "./schema";

export const multipleChoice: QuestionTypeDefinition<string[], MultipleChoiceProperties> = {
  type: "multiple_choice",
  label: "Multiple Choice",
  icon: ListChecks,
  color: "#f3d8e7",
  defaultProperties: { allow_multiple: false },
  Input: MultipleChoiceInput,
  schema,
  formatAnswer: formatChoices,
};
