"use client";

import { NumberSetting } from "../shared/settings";
import type { SettingsProps } from "../types";
import type { NumberProperties } from "./schema";

export function NumberSettings({ question, onChange }: SettingsProps<NumberProperties>) {
  const { min, max } = question.properties;
  return (
    <>
      <NumberSetting
        label="Min number"
        value={min}
        onChange={(value) => onChange({ min: value })}
        initial={Math.min(0, max ?? 0)}
        max={max ?? undefined}
      />
      <NumberSetting
        label="Max number"
        value={max}
        onChange={(value) => onChange({ max: value })}
        initial={Math.max(100, min ?? 100)}
        min={min ?? undefined}
      />
    </>
  );
}
