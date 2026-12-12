import { SquareChevronDown } from "lucide-react";
import { formatChoices } from "../shared/choice";
import { OptionsEditor } from "../shared/options-editor";
import type { QuestionTypeDefinition } from "../types";
import { DropdownInput } from "./Input";
import { schema, type DropdownProperties } from "./schema";
import { DropdownSettings } from "./Settings";

export const dropdown: QuestionTypeDefinition<string[], DropdownProperties> = {
  type: "dropdown",
  label: "Dropdown",
  icon: SquareChevronDown,
  color: "#f3d8e7",
  defaultProperties: { alphabetical_order: false },
  Input: DropdownInput,
  schema,
  formatAnswer: formatChoices,
  SettingsPanel: DropdownSettings,
  Editor: OptionsEditor,
};
