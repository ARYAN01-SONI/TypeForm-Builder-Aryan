import { Hash } from "lucide-react";
import type { NumberSummary } from "@/types/api";
import type { QuestionTypeDefinition } from "../types";
import { NumberInput } from "./Input";
import { schema, type NumberProperties } from "./schema";
import { NumberSettings } from "./Settings";
import { NumberSummaryView } from "./Summary";

export const number: QuestionTypeDefinition<number, NumberProperties, NumberSummary> = {
  type: "number",
  label: "Number",
  icon: Hash,
  color: "#d5eee0",
  defaultProperties: { min: null, max: null },
  Input: NumberInput,
  schema,
  formatAnswer: (value) => value.toLocaleString(),
  SettingsPanel: NumberSettings,
  SummaryView: NumberSummaryView,
};
