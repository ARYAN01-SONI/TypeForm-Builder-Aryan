import { Check, CornerDownLeft, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Typeform's "OK ✓  press Enter ↵" row; an inline error replaces it when validation fails. */
export function SubmitRow({
  onSubmit,
  error,
  errorId,
  hint = (
    <>
      press <strong className="font-semibold">Enter</strong>
      <CornerDownLeft className="inline size-3.5" aria-hidden />
    </>
  ),
  label = "OK",
  interactive,
  className,
}: {
  onSubmit: () => void;
  error?: string;
  /** Inputs point `aria-describedby` at this id while an error shows. */
  errorId?: string;
  hint?: ReactNode;
  label?: string;
  interactive: boolean;
  className?: string;
}) {
  if (error) {
    return (
      <div
        id={errorId}
        role="alert"
        className="mt-4 inline-flex animate-shake items-center gap-2 rounded-md bg-error-bg px-3 py-1.5 text-sm text-error"
      >
        <TriangleAlert className="size-4" aria-hidden />
        {error}
      </div>
    );
  }
  return (
    <div className={cn("mt-6 flex items-center gap-3", className)}>
      <button
        type="button"
        onClick={interactive ? onSubmit : undefined}
        tabIndex={interactive ? 0 : -1}
        className="inline-flex h-11 items-center gap-1.5 rounded-full bg-button px-5 text-lg font-semibold text-button-text shadow-sm transition hover:brightness-110 focus-visible:ring-4 focus-visible:ring-button/30 focus-visible:outline-none active:scale-[0.98]"
      >
        {label}
        <Check className="size-5" strokeWidth={3} aria-hidden />
      </button>
      {hint && <span className="hidden text-xs text-question/70 sm:inline">{hint}</span>}
    </div>
  );
}
