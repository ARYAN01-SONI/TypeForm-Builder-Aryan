"use client";

import { useId } from "react";
import { SubmitRow } from "../shared/submit-row";
import { answerFieldClass } from "../shared/text-field";
import type { InputProps } from "../types";
import { LONG_TEXT_MAX, type LongTextProperties } from "./schema";

export function LongTextInput({
  question,
  value,
  onChange,
  onSubmit,
  mode,
  error,
}: InputProps<string, LongTextProperties>) {
  const live = mode === "live";
  const errorId = useId();
  return (
    <div className="w-full">
      <textarea
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          // Enter submits; Shift+Enter inserts a line break.
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            onSubmit();
          }
        }}
        rows={1}
        placeholder="Type your answer here..."
        maxLength={question.properties.max_length ?? LONG_TEXT_MAX}
        readOnly={!live}
        tabIndex={live ? 0 : -1}
        autoFocus={live}
        aria-label={question.title}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={`${answerFieldClass} field-sizing-content max-h-[40vh] resize-none`}
      />
      <p className="mt-2 text-xs text-question/70 [@media(hover:none)]:hidden">
        <strong className="font-semibold">Shift ⇧ + Enter ↵</strong> to make a line break
      </p>
      <SubmitRow interactive={live} onSubmit={onSubmit} error={error} errorId={errorId} />
    </div>
  );
}
