"use client";

import { useId } from "react";
import { ChoiceOption, letter } from "../shared/choice-option";
import { SubmitRow } from "../shared/submit-row";
import { useHotkeys } from "../shared/use-hotkeys";
import type { InputProps } from "../types";
import type { MultipleChoiceProperties } from "./schema";

export function MultipleChoiceInput({
  question,
  value = [],
  onChange,
  onSubmit,
  mode,
  error,
}: InputProps<string[], MultipleChoiceProperties>) {
  const live = mode === "live";
  const multiple = question.properties.allow_multiple;
  const errorId = useId();

  const toggle = (id: string) => {
    if (!multiple) return onChange([id], { submit: true });
    onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);
  };

  useHotkeys(live, (event) => {
    // Only A–Z, which are the hints shown on the first 26 options.
    const option = /^[a-z]$/i.test(event.key)
      ? question.options[event.key.toUpperCase().charCodeAt(0) - 65]
      : undefined;
    if (option) toggle(option.id);
    else if (event.key === "Enter") onSubmit();
    else return false;
    return true;
  });

  return (
    <div>
      {multiple && <p className="mb-3 text-sm text-question/70">Choose as many as you like</p>}
      <div
        role="listbox"
        aria-label={question.title}
        aria-multiselectable={multiple}
        aria-describedby={error ? errorId : undefined}
        className="inline-flex max-w-full min-w-48 flex-col gap-2"
      >
        {question.options.map((option, index) => (
          <ChoiceOption
            key={option.id}
            keyHint={index < 26 ? letter(index) : undefined}
            selected={value.includes(option.id)}
            onSelect={() => toggle(option.id)}
            interactive={live}
          >
            {option.label || `Choice ${index + 1}`}
          </ChoiceOption>
        ))}
      </div>
      {(multiple || error || value.length > 0) && (
        <SubmitRow interactive={live} onSubmit={onSubmit} error={error} errorId={errorId} />
      )}
    </div>
  );
}
