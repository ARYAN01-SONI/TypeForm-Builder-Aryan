"use client";

import { useId, useState, type ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

/** One labelled control in the builder's settings panel. */
export function SettingRow({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-9 items-center justify-between gap-3">
      <label htmlFor={htmlFor} className="text-sm text-ink">
        {label}
      </label>
      {children}
    </div>
  );
}

export function SwitchSetting({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  const id = useId();
  return (
    <SettingRow label={label} htmlFor={id}>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </SettingRow>
  );
}

/**
 * An optional number: a switch turns the limit on (starting at `initial`) or off (null).
 * Typed values are only saved when they are valid; an invalid draft is outlined in red.
 */
export function NumberSetting({
  label,
  value,
  onChange,
  initial,
  min = -Infinity,
  max = Infinity,
  integer = false,
}: {
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
  initial: number;
  min?: number;
  max?: number;
  integer?: boolean;
}) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const isValid = (n: number) =>
    Number.isFinite(n) && n >= min && n <= max && (!integer || Number.isInteger(n));
  const invalid = draft !== null && (draft.trim() === "" || !isValid(Number(draft)));

  return (
    <div>
      <SettingRow label={label} htmlFor={id}>
        <Switch
          id={id}
          checked={value !== null}
          onCheckedChange={(on) => onChange(on ? initial : null)}
        />
      </SettingRow>
      {value !== null && (
        <Input
          type="number"
          aria-label={label}
          aria-invalid={invalid}
          value={draft ?? String(value)}
          min={Number.isFinite(min) ? min : undefined}
          max={Number.isFinite(max) ? max : undefined}
          step={integer ? 1 : "any"}
          onChange={(e) => {
            setDraft(e.target.value);
            const next = Number(e.target.value);
            if (e.target.value.trim() !== "" && isValid(next)) onChange(next);
          }}
          onBlur={() => setDraft(null)}
          className={cn("mt-1 mb-2 h-9", invalid && "border-danger focus:border-danger")}
        />
      )}
    </div>
  );
}
