"use client";

import { useId } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { SettingRow } from "../shared/settings";
import type { SettingsProps } from "../types";
import { RATING_SHAPES, type RatingProperties, type RatingShape } from "./schema";

// The backend allows 3–10 steps.
const STEPS = Array.from({ length: 8 }, (_, i) => String(i + 3));

export function RatingSettings({ question, onChange }: SettingsProps<RatingProperties>) {
  const stepsId = useId();
  const shapeId = useId();
  return (
    <>
      <SettingRow label="Steps" htmlFor={stepsId}>
        <Select
          value={String(question.properties.steps)}
          onValueChange={(steps) => onChange({ steps: Number(steps) })}
        >
          <SelectTrigger id={stepsId} className="h-9 w-28" />
          <SelectContent>
            {STEPS.map((steps) => (
              <SelectItem key={steps} value={steps}>
                {steps}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </SettingRow>
      <SettingRow label="Shape" htmlFor={shapeId}>
        <Select
          value={question.properties.shape}
          onValueChange={(shape) => onChange({ shape: shape as RatingShape })}
        >
          <SelectTrigger id={shapeId} className="h-9 w-28 capitalize" />
          <SelectContent>
            {RATING_SHAPES.map((shape) => (
              <SelectItem key={shape} value={shape} className="capitalize">
                {shape}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </SettingRow>
    </>
  );
}
