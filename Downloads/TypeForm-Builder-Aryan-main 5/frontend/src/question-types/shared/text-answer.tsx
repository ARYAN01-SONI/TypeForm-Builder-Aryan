"use client";

import { Mic, MicOff } from "lucide-react";
import { useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useSpeechInput } from "@/lib/voice/use-voice";
import { SubmitRow } from "./submit-row";
import { AnswerField } from "./text-field";

/** Underlined single-line answer + voice mic + OK row, shared by short text, email and number. */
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
  const { listening, toggle } = useSpeechInput(onChange);

  return (
    <div className="w-full">
      <div className="relative flex items-center gap-2">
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
          className={cn(live && "pr-11")}
          {...inputProps}
        />
        {live && (
          <button
            type="button"
            onClick={toggle}
            title={listening ? "Stop voice input" : "Speak your answer"}
            aria-label={listening ? "Stop voice input" : "Speak your answer"}
            className={cn(
              "absolute right-0 bottom-2 grid size-9 place-items-center rounded-full transition-all",
              listening
                ? "animate-pulse bg-answer text-white ring-4 ring-answer/25"
                : "text-answer/60 hover:bg-answer/10 hover:text-answer",
            )}
          >
            {listening ? <MicOff className="size-4" /> : <Mic className="size-4" />}
          </button>
        )}
      </div>
      <SubmitRow interactive={live} onSubmit={onSubmit} error={error} errorId={errorId} />
    </div>
  );
}
