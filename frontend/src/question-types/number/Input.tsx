"use client";

import { useState } from "react";
import { TextAnswer } from "../shared/text-answer";
import type { InputProps } from "../types";
import type { NumberProperties } from "./schema";

export function NumberInput({
  question,
  value,
  onChange,
  onSubmit,
  mode,
  error,
}: InputProps<number, NumberProperties>) {
  // Keep the raw text so partial input like "-" or "2." survives while typing.
  const [text, setText] = useState(value === undefined ? "" : String(value));
  return (
    <TextAnswer
      value={text}
      onChange={(raw) => {
        const next = raw.replace(/[^\d.-]/g, "");
        setText(next);
        onChange(next === "" ? undefined : Number(next));
      }}
      onSubmit={onSubmit}
      live={mode === "live"}
      error={error}
      label={question.title}
      inputMode="decimal"
      placeholder="Type your answer here..."
    />
  );
}
