"use client";

import { useId } from "react";
import { ChoiceOption } from "../shared/choice-option";
import { SubmitRow } from "../shared/submit-row";
import { useHotkeys } from "../shared/use-hotkeys";
import type { InputProps } from "../types";
import type { YesNoProperties } from "./schema";

const CHOICES = [
  { key: "Y", label: "Yes", value: true },
  { key: "N", label: "No", value: false },
] as const;

export function YesNoInput({
  question,
  value,
  onChange,
  onSubmit,
  mode,
  error,
}: InputProps<boolean, YesNoProperties>) {
  const live = mode === "live";
  const errorId = useId();
  const pick = (choice: boolean) => onChange(choice, { submit: true });

  useHotkeys(live, (event) => {
    const choice = CHOICES.find((c) => c.key === event.key.toUpperCase());
    if (choice) pick(choice.value);
    else if (event.key === "Enter") onSubmit();
    else return false;
    return true;
  });

  return (
    <div>
      <div
        role="listbox"
        aria-label={question.title}
        aria-describedby={error ? errorId : undefined}
        className="inline-flex w-44 flex-col gap-2"
      >
        {CHOICES.map((choice) => (
          <ChoiceOption
            key={choice.key}
            keyHint={choice.key}
            selected={value === choice.value}
            onSelect={() => pick(choice.value)}
            interactive={live}
          >
            {choice.label}
          </ChoiceOption>
        ))}
      </div>
      {(error || value !== undefined) && (
        <SubmitRow interactive={live} onSubmit={onSubmit} error={error} errorId={errorId} />
      )}
    </div>
  );
}
