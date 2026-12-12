"use client";

import { Plus, X } from "lucide-react";
import { useLayoutEffect, useRef, useState, type ComponentProps } from "react";
import type { OptionOut } from "@/types/api";
import type { EditorProps } from "../types";
import { letter } from "./choice-option";
import { newOption } from "./options";

const LABEL_MAX = 500;

/**
 * The choice list as the respondent sees it, but every label is editable in place.
 * Enter adds the next choice; Backspace in an empty choice removes it.
 */
export function OptionsEditor({ question, onOptionsChange }: EditorProps<unknown>) {
  const { options } = question;
  const [focusId, setFocusId] = useState<string | null>(null);

  const update = (change: (options: OptionOut[]) => OptionOut[]) =>
    onOptionsChange((latest) => change(latest).map((o, position) => ({ ...o, position })));

  const rename = (id: string, label: string) =>
    update((latest) => latest.map((o) => (o.id === id ? { ...o, label } : o)));

  /** Inserts a blank choice after `id`, or at the end. */
  const insertAfter = (id?: string) => {
    const option = newOption();
    update((latest) => {
      const index = latest.findIndex((o) => o.id === id);
      return latest.toSpliced(index < 0 ? latest.length : index + 1, 0, option);
    });
    setFocusId(option.id);
  };

  // The API needs at least one option.
  const remove = (id: string) => {
    if (options.length === 1) return;
    const index = options.findIndex((o) => o.id === id);
    setFocusId((options[index - 1] ?? options[index + 1])?.id ?? null);
    update((latest) => latest.filter((o) => o.id !== id));
  };

  return (
    <div className="inline-flex max-w-full min-w-64 flex-col gap-2">
      {options.map((option, index) => (
        <div
          key={option.id}
          className="group flex items-center gap-3 rounded-md border border-answer/50 bg-answer/10 px-2 py-1.5 text-answer focus-within:border-answer focus-within:ring-1 focus-within:ring-answer"
        >
          <kbd className="grid h-6 min-w-6 shrink-0 place-items-center rounded-[3px] border border-answer/50 bg-form-bg px-1 font-sans text-xs font-semibold">
            {letter(index)}
          </kbd>
          <LabelInput
            value={option.label}
            focus={option.id === focusId}
            onFocused={() => setFocusId(null)}
            placeholder={`Choice ${index + 1}`}
            aria-label={`Choice ${index + 1}`}
            maxLength={LABEL_MAX}
            onChange={(e) => rename(option.id, e.target.value)}
            // A choice is never saved blank.
            onBlur={(e) => !e.target.value.trim() && rename(option.id, `Choice ${index + 1}`)}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing) return;
              if (e.key === "Enter") {
                e.preventDefault();
                insertAfter(option.id);
              } else if (e.key === "Backspace" && e.currentTarget.value === "") {
                e.preventDefault();
                remove(option.id);
              }
            }}
            className="field-sizing-content min-w-24 flex-1 bg-transparent text-lg outline-none placeholder:text-answer/40 sm:text-xl"
          />
          <button
            type="button"
            aria-label={`Delete choice ${index + 1}`}
            disabled={options.length === 1}
            onClick={() => remove(option.id)}
            className="rounded p-0.5 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 hover:bg-answer/15 disabled:hidden"
          >
            <X className="size-4" />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => insertAfter()}
        className="mt-1 inline-flex items-center gap-1 self-start rounded px-1 text-sm font-medium text-answer underline-offset-4 hover:underline"
      >
        <Plus className="size-4" /> Add choice
      </button>
    </div>
  );
}

/**
 * Uncontrolled, so typing is never reset by a re-render that lags behind the keyboard.
 * The DOM is only rewritten when `value` changes from outside (e.g. a rollback).
 */
function LabelInput({
  value,
  focus,
  onFocused,
  ...props
}: Omit<ComponentProps<"input">, "value" | "defaultValue"> & {
  value: string;
  focus: boolean;
  onFocused: () => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useLayoutEffect(() => {
    if (ref.current && ref.current.value !== value) ref.current.value = value;
  }, [value]);
  useLayoutEffect(() => {
    if (!focus) return;
    ref.current?.focus();
    onFocused();
  }, [focus, onFocused]);
  return <input ref={ref} defaultValue={value} {...props} />;
}
