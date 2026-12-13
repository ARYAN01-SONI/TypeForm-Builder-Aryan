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
 * A valid typed value is saved as you type (the autosave debounces it); an invalid one only
 * shows its error, and reverts on blur or Enter.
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
  const errorId = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const error = draft === null ? null : problem(draft, min, max, integer);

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
        <div className="mt-1 mb-2">
          <Input
            type="number"
            aria-label={`${label} value`}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : undefined}
            value={draft ?? String(value)}
            min={Number.isFinite(min) ? min : undefined}
            max={Number.isFinite(max) ? max : undefined}
            step={integer ? 1 : "any"}
            onChange={(e) => {
              const next = e.target.value;
              setDraft(next);
              if (!problem(next, min, max, integer) && Number(next) !== value)
                onChange(Number(next));
            }}
            onBlur={() => setDraft(null)}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            className={cn("h-9", error && "border-danger focus:border-danger")}
          />
          {error && (
            <p id={errorId} className="mt-1 text-xs text-danger">
              {error}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function problem(text: string, min: number, max: number, integer: boolean) {
  const n = Number(text);
  if (text.trim() === "" || !Number.isFinite(n)) return "Enter a number";
  if (integer && !Number.isInteger(n)) return "Must be a whole number";
  if (n < min) return `Must be at least ${min}`;
  if (n > max) return `Must be at most ${max}`;
  return null;
}
