import { Mail } from "lucide-react";
import type { TextSummary } from "@/types/api";
import { TextSummaryView } from "../shared/text-summary";
import type { QuestionTypeDefinition } from "../types";
import { EmailInput } from "./Input";
import { schema, type EmailProperties } from "./schema";

export const email: QuestionTypeDefinition<string, EmailProperties, TextSummary> = {
  type: "email",
  label: "Email",
  icon: Mail,
  color: "#e6dcf3",
  defaultProperties: {},
  Input: EmailInput,
  schema,
  formatAnswer: (value) => value,
  SettingsPanel: null,
  SummaryView: TextSummaryView,
};
