"use client";

import { NumberSetting } from "../shared/settings";
import type { SettingsProps } from "../types";
import { LONG_TEXT_MAX, type LongTextProperties } from "./schema";

export function LongTextSettings({ question, onChange }: SettingsProps<LongTextProperties>) {
  return (
    <NumberSetting
      label="Max characters"
      value={question.properties.max_length}
      onChange={(max_length) => onChange({ max_length })}
      initial={1000}
      min={1}
      max={LONG_TEXT_MAX}
      integer
    />
  );
}
