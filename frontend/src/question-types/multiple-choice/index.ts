import { ListChecks } from "lucide-react";
import { formatChoices } from "../shared/choice";
import { OptionsEditor } from "../shared/options-editor";
import type { QuestionTypeDefinition } from "../types";
import { MultipleChoiceInput } from "./Input";
import { schema, type MultipleChoiceProperties } from "./schema";
import { MultipleChoiceSettings } from "./Settings";

export const multipleChoice: QuestionTypeDefinition<string[], MultipleChoiceProperties> = {
  type: "multiple_choice",
  label: "Multiple Choice",
  icon: ListChecks,
  color: "#f3d8e7",
  defaultProperties: { allow_multiple: false },
  Input: MultipleChoiceInput,
  schema,
  formatAnswer: formatChoices,
  SettingsPanel: MultipleChoiceSettings,
  Editor: OptionsEditor,
};
