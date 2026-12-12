import { ListChecks } from "lucide-react";
import type { ChoiceSummary } from "@/types/api";
import { formatChoices } from "../shared/choice";
import { ChoiceSummaryView } from "../shared/choice-summary";
import { OptionsEditor } from "../shared/options-editor";
import type { QuestionTypeDefinition } from "../types";
import { MultipleChoiceInput } from "./Input";
import { schema, type MultipleChoiceProperties } from "./schema";
import { MultipleChoiceSettings } from "./Settings";

export const multipleChoice: QuestionTypeDefinition<
  string[],
  MultipleChoiceProperties,
  ChoiceSummary
> = {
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
  SummaryView: ChoiceSummaryView,
};
