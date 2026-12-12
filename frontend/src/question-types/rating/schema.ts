import { z } from "zod";
import { answer, messages } from "../shared/validation";
import type { Question } from "../types";

export const RATING_SHAPES = ["star", "heart", "thumb", "crown", "lightning"] as const;
export type RatingShape = (typeof RATING_SHAPES)[number];

export interface RatingProperties {
  steps: number;
  shape: RatingShape;
}

export const schema = ({ required, properties: { steps } }: Question<RatingProperties>) =>
  answer(
    required,
    z
      .number()
      .int(messages.rating(steps))
      .min(1, messages.rating(steps))
      .max(steps, messages.rating(steps)),
  );
