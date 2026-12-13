"use client";

import { Input } from "@/components/ui/input";
import { NumberSetting } from "../shared/settings";
import type { SettingsProps } from "../types";
import type { FileUploadProperties } from "./schema";

export function FileUploadSettings({ question, onChange }: SettingsProps<FileUploadProperties>) {
  return (
    <div className="space-y-4">
      <NumberSetting
        label="Max file size (MB)"
        value={question.properties.max_size_mb ?? 10}
        onChange={(max_size_mb) => onChange({ max_size_mb: max_size_mb ?? 10 })}
        initial={10}
        min={1}
        max={50}
        integer
      />
      <div className="space-y-1.5">
        <label className="block text-sm text-ink">Allowed extensions</label>
        <Input
          value={question.properties.allowed_types ?? "pdf,png,jpg,docx"}
          onChange={(e) => onChange({ allowed_types: e.target.value })}
          placeholder="pdf,png,jpg,docx"
        />
      </div>
    </div>
  );
}
