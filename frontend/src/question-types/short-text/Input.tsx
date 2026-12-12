"use client";

import { TextAnswer } from "../shared/text-answer";
import type { InputProps } from "../types";
import { SHORT_TEXT_MAX, type ShortTextProperties } from "./schema";

export function ShortTextInput({
  question,
  value,
  onChange,
  onSubmit,
  mode,
  error,
}: InputProps<string, ShortTextProperties>) {
  return (
    <TextAnswer
      value={value ?? ""}
      onChange={onChange}
      onSubmit={onSubmit}
      live={mode === "live"}
      error={error}
      label={question.title}
      placeholder="Type your answer here..."
      maxLength={question.properties.max_length ?? SHORT_TEXT_MAX}
    />
  );
}
