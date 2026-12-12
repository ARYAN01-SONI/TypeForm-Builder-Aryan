import { Star } from "lucide-react";
import type { RatingSummary } from "@/types/api";
import type { QuestionTypeDefinition } from "../types";
import { RatingInput } from "./Input";
import { schema, type RatingProperties } from "./schema";
import { RatingSettings } from "./Settings";
import { RatingSummaryView } from "./Summary";

export const rating: QuestionTypeDefinition<number, RatingProperties, RatingSummary> = {
  type: "rating",
  label: "Rating",
  icon: Star,
  color: "#fbe6c6",
  defaultProperties: { steps: 5, shape: "star" },
  Input: RatingInput,
  schema,
  formatAnswer: (value, q) => `${value} / ${q.properties.steps}`,
  SettingsPanel: RatingSettings,
  SummaryView: RatingSummaryView,
};
