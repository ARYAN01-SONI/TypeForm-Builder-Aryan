import { Hash } from "lucide-react";
import type { QuestionTypeDefinition } from "../types";
import { NumberInput } from "./Input";
import { schema, type NumberProperties } from "./schema";
import { NumberSettings } from "./Settings";

export const number: QuestionTypeDefinition<number, NumberProperties> = {
  type: "number",
  label: "Number",
  icon: Hash,
  color: "#d5eee0",
  defaultProperties: { min: null, max: null },
  Input: NumberInput,
  schema,
  formatAnswer: (value) => value.toLocaleString(),
  SettingsPanel: NumberSettings,
};
