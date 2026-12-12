"use client";

import { SwitchSetting } from "../shared/settings";
import type { SettingsProps } from "../types";
import type { DropdownProperties } from "./schema";

export function DropdownSettings({ question, onChange }: SettingsProps<DropdownProperties>) {
  return (
    <SwitchSetting
      label="Alphabetical order"
      checked={question.properties.alphabetical_order}
      onChange={(alphabetical_order) => onChange({ alphabetical_order })}
    />
  );
}
