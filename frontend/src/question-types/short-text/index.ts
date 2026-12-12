import { TextCursorInput } from "lucide-react";
import type { QuestionTypeDefinition } from "../types";
import { ShortTextInput } from "./Input";
import { schema, type ShortTextProperties } from "./schema";
import { ShortTextSettings } from "./Settings";

export const shortText: QuestionTypeDefinition<string, ShortTextProperties> = {
  type: "short_text",
  label: "Short Text",
  icon: TextCursorInput,
  color: "#d5e5f6",
  defaultProperties: { max_length: null },
  Input: ShortTextInput,
  schema,
  formatAnswer: (value) => value,
  SettingsPanel: ShortTextSettings,
};
