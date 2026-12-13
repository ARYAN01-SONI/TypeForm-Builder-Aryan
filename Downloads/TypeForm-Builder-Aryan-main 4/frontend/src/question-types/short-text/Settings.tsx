"use client";

import { NumberSetting } from "../shared/settings";
import type { SettingsProps } from "../types";
import { SHORT_TEXT_MAX, type ShortTextProperties } from "./schema";

export function ShortTextSettings({ question, onChange }: SettingsProps<ShortTextProperties>) {
  return (
    <NumberSetting
      label="Max characters"
      value={question.properties.max_length}
      onChange={(max_length) => onChange({ max_length })}
      initial={100}
      min={1}
      max={SHORT_TEXT_MAX}
      integer
    />
  );
}
