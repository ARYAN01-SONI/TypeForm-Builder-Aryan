"use client";

import { useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * Plain text edited in place on the canvas, like Typeform's question title.
 * The DOM is only rewritten when `value` changes from outside (another question, a rollback),
 * so the caret stays put while typing.
 */
export function InlineText({
  value,
  onChange,
  placeholder,
  label,
  maxLength,
  suffix,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  label: string;
  maxLength: number;
  /** Shown right after the text, e.g. the required asterisk. */
  suffix?: string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (ref.current && ref.current.textContent !== value) ref.current.textContent = value;
  }, [value]);

  return (
    <div
      // Clicking the rest of the line edits too, with the caret at the end.
      onMouseDown={(e) => {
        if (e.target !== e.currentTarget || !ref.current) return;
        e.preventDefault();
        ref.current.focus();
        getSelection()?.selectAllChildren(ref.current);
        getSelection()?.collapseToEnd();
      }}
      className={cn("relative cursor-text", className)}
    >
      {!value && (
        <span aria-hidden className="pointer-events-none absolute inset-0 opacity-40">
          {placeholder}
        </span>
      )}
      <span
        ref={ref}
        role="textbox"
        aria-label={label}
        tabIndex={0}
        contentEditable="plaintext-only"
        suppressContentEditableWarning
        onInput={(e) => onChange((e.currentTarget.textContent ?? "").slice(0, maxLength))}
        onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
        // Inline, so the suffix follows the text; empty, it fills the line to stay clickable.
        className={cn(
          "break-words whitespace-pre-wrap outline-none",
          value ? "inline" : "inline-block min-h-[1lh] w-full",
        )}
      />
      {value && suffix}
    </div>
  );
}
