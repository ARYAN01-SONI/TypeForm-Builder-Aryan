"use client";

import { ChevronDown, X } from "lucide-react";
import { useId, useMemo, useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";
import { ChoiceOption } from "../shared/choice-option";
import { SubmitRow } from "../shared/submit-row";
import { AnswerField } from "../shared/text-field";
import type { InputProps } from "../types";
import type { DropdownProperties } from "./schema";

/**
 * Type-to-filter combobox. The list opens on a click or tap, typing, ↓ or the chevron (not on focus).
 * Enter picks only an option the respondent typed or arrowed to; otherwise it submits.
 */
export function DropdownInput({
  question,
  value,
  onChange,
  onSubmit,
  mode,
  error,
}: InputProps<string[], DropdownProperties>) {
  const live = mode === "live";
  const listId = useId();
  const errorId = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(-1); // -1: nothing highlighted yet

  const options = useMemo(
    () =>
      question.properties.alphabetical_order
        ? question.options.toSorted((a, b) => a.label.localeCompare(b.label))
        : question.options,
    [question.options, question.properties.alphabetical_order],
  );
  const selected = options.find((o) => o.id === value?.[0]);
  const needle = query.trim().toLowerCase();
  const matches = options.filter((o) => o.label.toLowerCase().includes(needle));

  const close = () => {
    setOpen(false);
    setQuery("");
    setActive(-1);
  };

  const pick = (id: string) => {
    close();
    onChange([id], { submit: true });
  };

  const move = (step: number) => {
    const next = Math.min(Math.max(active + step, 0), matches.length - 1);
    setActive(next);
    document.getElementById(`${listId}-${next}`)?.scrollIntoView({ block: "nearest" });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) return;
    const handlers: Record<string, () => void> = {
      ArrowDown: () => {
        setOpen(true);
        move(1);
      },
      // Closed, ↑ is left to the respondent flow (previous question).
      ...(open && { ArrowUp: () => move(-1) }),
      Escape: close,
      Enter: () => {
        const match = open ? matches[active] : undefined;
        if (match) return pick(match.id);
        close(); // so the validation error below is visible
        onSubmit();
      },
    };
    const handler = handlers[event.key];
    if (handler) {
      event.preventDefault();
      handler();
    }
  };

  return (
    <div className="w-full">
      <div className="relative">
        <AnswerField
          role="combobox"
          aria-label={question.title}
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={open && matches[active] ? `${listId}-${active}` : undefined}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          value={open ? query : (selected?.label ?? "")}
          placeholder="Type or select an option"
          readOnly={!live}
          tabIndex={live ? 0 : -1}
          autoFocus={live}
          onBlur={close}
          onClick={() => live && setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onKeyDown={onKeyDown}
          // The placeholder must fit beside the buttons at 375 px.
          className={cn(
            "placeholder:text-xl sm:placeholder:text-[length:inherit]",
            selected && live ? "pr-24" : "pr-12",
          )}
        />
        <div className="absolute right-0 bottom-0 flex items-center text-answer">
          {selected && live && (
            <button
              type="button"
              aria-label="Clear selection"
              onClick={() => onChange(undefined)}
              className="grid size-11 place-items-center rounded hover:bg-answer/10"
            >
              <X className="size-5" />
            </button>
          )}
          <button
            type="button"
            aria-label={open ? "Hide options" : "Show options"}
            tabIndex={-1}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => live && (open ? close() : setOpen(true))}
            className="grid size-11 place-items-center rounded hover:bg-answer/10"
          >
            <ChevronDown className={cn("size-6 transition-transform", open && "rotate-180")} />
          </button>
        </div>
      </div>

      {open ? (
        <div
          id={listId}
          role="listbox"
          // Keep focus in the field while clicking an option.
          onMouseDown={(e) => e.preventDefault()}
          className="mt-3 flex max-h-72 flex-col gap-1.5 overflow-y-auto overscroll-contain pr-1"
        >
          {matches.map((option, index) => (
            <ChoiceOption
              key={option.id}
              id={`${listId}-${index}`}
              selected={option.id === selected?.id}
              highlighted={index === active}
              onSelect={() => pick(option.id)}
              interactive
            >
              {option.label}
            </ChoiceOption>
          ))}
          {matches.length === 0 && <p className="py-2 text-answer/70">No suggestions found</p>}
        </div>
      ) : (
        <SubmitRow interactive={live} onSubmit={onSubmit} error={error} errorId={errorId} />
      )}
    </div>
  );
}
