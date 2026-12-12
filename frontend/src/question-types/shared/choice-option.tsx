import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A bordered answer row with a key badge (A, B, Y, N…), as in Typeform's choice questions. */
export function ChoiceOption({
  id,
  keyHint,
  selected,
  highlighted = false,
  onSelect,
  interactive,
  children,
}: {
  id?: string;
  keyHint?: string;
  selected: boolean;
  highlighted?: boolean;
  onSelect: () => void;
  interactive: boolean;
  children: ReactNode;
}) {
  return (
    <button
      id={id}
      type="button"
      role="option"
      aria-selected={selected}
      tabIndex={interactive ? 0 : -1}
      onClick={interactive ? onSelect : undefined}
      // Enter means OK (the question's hotkeys); only a click or Space toggles the choice.
      onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
      className={cn(
        "flex w-full min-w-0 items-center gap-3 rounded-md border border-answer/50 bg-answer/10 px-2 py-2 text-left text-lg text-answer transition-colors sm:text-xl",
        interactive &&
          "hover:bg-answer/20 focus-visible:ring-2 focus-visible:ring-answer/40 focus-visible:outline-none",
        highlighted && "bg-answer/20",
        selected && "animate-blink border-answer bg-answer/20 ring-1 ring-answer",
        !interactive && "cursor-default",
      )}
    >
      {keyHint && (
        <kbd
          className={cn(
            "grid h-6 min-w-6 shrink-0 place-items-center rounded-[3px] border border-answer/50 bg-form-bg px-1 [font-family:inherit] text-xs font-semibold",
            selected && "border-answer bg-answer text-button-text",
          )}
        >
          {keyHint}
        </kbd>
      )}
      <span className="min-w-0 flex-1 break-words">{children}</span>
      <Check
        className={cn("size-5 shrink-0", !selected && "invisible")}
        strokeWidth={2.5}
        aria-hidden
      />
    </button>
  );
}

export const letter = (index: number) => String.fromCharCode(65 + index);
