import { TextCursorInput } from "lucide-react";
import type { TextSummary } from "@/types/api";
import { TextSummaryView } from "../shared/text-summary";
import type { QuestionTypeDefinition } from "../types";
import { ShortTextInput } from "./Input";
import { schema, type ShortTextProperties } from "./schema";
import { ShortTextSettings } from "./Settings";

export const shortText: QuestionTypeDefinition<string, ShortTextProperties, TextSummary> = {
  type: "short_text",
  label: "Short Text",
  icon: TextCursorInput,
  color: "#d5e5f6",
  defaultProperties: { max_length: null },
  Input: ShortTextInput,
  schema,
  formatAnswer: (value) => value,
  SettingsPanel: ShortTextSettings,
  SummaryView: TextSummaryView,
};
