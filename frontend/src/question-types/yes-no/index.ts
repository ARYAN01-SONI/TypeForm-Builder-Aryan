import { Contrast } from "lucide-react";
import type { YesNoSummary } from "@/types/api";
import type { QuestionTypeDefinition } from "../types";
import { YesNoInput } from "./Input";
import { schema, type YesNoProperties } from "./schema";
import { YesNoSummaryView } from "./Summary";

export const yesNo: QuestionTypeDefinition<boolean, YesNoProperties, YesNoSummary> = {
  type: "yes_no",
  label: "Yes/No",
  icon: Contrast,
  color: "#f3d8e7",
  defaultProperties: {},
  Input: YesNoInput,
  schema,
  formatAnswer: (value) => (value ? "Yes" : "No"),
  SettingsPanel: null,
  SummaryView: YesNoSummaryView,
};
