import { AlignLeft } from "lucide-react";
import type { QuestionTypeDefinition } from "../types";
import { LongTextInput } from "./Input";
import { schema, type LongTextProperties } from "./schema";
import { LongTextSettings } from "./Settings";

export const longText: QuestionTypeDefinition<string, LongTextProperties> = {
  type: "long_text",
  label: "Long Text",
  icon: AlignLeft,
  color: "#d5e5f6",
  defaultProperties: { max_length: null },
  Input: LongTextInput,
  schema,
  formatAnswer: (value) => value,
  SettingsPanel: LongTextSettings,
};
