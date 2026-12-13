"use client";

import { TextAnswer } from "../shared/text-answer";
import type { InputProps } from "../types";
import { EMAIL_MAX, type EmailProperties } from "./schema";

export function EmailInput({
  question,
  value,
  onChange,
  onSubmit,
  mode,
  error,
}: InputProps<string, EmailProperties>) {
  return (
    <TextAnswer
      value={value ?? ""}
      onChange={onChange}
      onSubmit={onSubmit}
      live={mode === "live"}
      error={error}
      label={question.title}
      type="email"
      inputMode="email"
      autoComplete="email"
      placeholder="name@example.com"
      maxLength={EMAIL_MAX}
    />
  );
}
