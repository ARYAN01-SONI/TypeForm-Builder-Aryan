import { Star } from "lucide-react";
import type { QuestionTypeDefinition } from "../types";
import { RatingInput } from "./Input";
import { schema, type RatingProperties } from "./schema";

export const rating: QuestionTypeDefinition<number, RatingProperties> = {
  type: "rating",
  label: "Rating",
  icon: Star,
  color: "#fbe6c6",
  defaultProperties: { steps: 5, shape: "star" },
  Input: RatingInput,
  schema,
  formatAnswer: (value, q) => `${value} / ${q.properties.steps}`,
};
