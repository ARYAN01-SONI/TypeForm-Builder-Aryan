import { Contrast } from "lucide-react";
import type { QuestionTypeDefinition } from "../types";
import { YesNoInput } from "./Input";
import { schema, type YesNoProperties } from "./schema";

export const yesNo: QuestionTypeDefinition<boolean, YesNoProperties> = {
  type: "yes_no",
  label: "Yes/No",
  icon: Contrast,
  color: "#f3d8e7",
  defaultProperties: {},
  Input: YesNoInput,
  schema,
  formatAnswer: (value) => (value ? "Yes" : "No"),
  SettingsPanel: null,
};
