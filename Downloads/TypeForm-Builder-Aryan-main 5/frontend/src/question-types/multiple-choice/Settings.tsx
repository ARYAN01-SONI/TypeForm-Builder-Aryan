"use client";

import { SwitchSetting } from "../shared/settings";
import type { SettingsProps } from "../types";
import type { MultipleChoiceProperties } from "./schema";

export function MultipleChoiceSettings({
  question,
  onChange,
}: SettingsProps<MultipleChoiceProperties>) {
  return (
    <SwitchSetting
      label="Multiple selection"
      checked={question.properties.allow_multiple}
      onChange={(allow_multiple) => onChange({ allow_multiple })}
    />
  );
}
