"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import { AnswerField } from "./text-field";
import { SubmitRow } from "./submit-row";

/** Underlined single-line answer + OK row, shared by short text, email and number. */
export function TextAnswer({
  value,
  onChange,
  onSubmit,
  live,
  error,
  label,
  ...inputProps
}: Omit<ComponentProps<"input">, "value" | "onChange" | "onSubmit"> & {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  live: boolean;
  error?: string;
  label: ReactNode;
}) {
  const errorId = useId();
  return (
    <div className="w-full">
      <AnswerField
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.nativeEvent.isComposing) {
            e.preventDefault();
            onSubmit();
          }
        }}
        readOnly={!live}
        tabIndex={live ? 0 : -1}
        autoFocus={live}
        aria-label={typeof label === "string" ? label : undefined}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        {...inputProps}
      />
      <SubmitRow interactive={live} onSubmit={onSubmit} error={error} errorId={errorId} />
    </div>
  );
}
