import { ChevronDown, ChevronUp } from "lucide-react";
import Link from "next/link";
import { LogoMark } from "@/components/common/logo";
import { APP_NAME } from "@/lib/constants";

export function ProgressBar({ answered, total }: { answered: number; total: number }) {
  return (
    <div
      role="progressbar"
      aria-label="Answered questions"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={answered}
      className="absolute inset-x-0 top-0 z-10 h-1 bg-answer/15"
    >
      <div
        className="h-full bg-answer transition-[width] duration-500 ease-out"
        style={{ width: `${total > 0 ? (answered / total) * 100 : 0}%` }}
      />
    </div>
  );
}

/** Typeform's bottom-right ↑ / ↓ arrows; a missing handler disables its arrow. */
export function FlowNav({
  answered,
  total,
  onBack,
  onNext,
}: {
  answered: number;
  total: number;
  onBack?: () => void;
  onNext?: () => void;
}) {
  const arrow =
    "grid size-11 place-items-center bg-button text-button-text transition hover:brightness-110 disabled:opacity-50 disabled:hover:brightness-100 sm:size-9";
  return (
    <div className="flex items-center gap-3">
      {/* One text node, so it is only announced when the count changes. */}
      <p aria-live="polite" className="sr-only text-xs text-question/70 sm:not-sr-only">
        {`${answered} of ${total} answered`}
      </p>
      <div className="flex gap-px overflow-hidden rounded-md shadow-sm">
        <button
          type="button"
          aria-label="Previous question"
          disabled={!onBack}
          onClick={onBack}
          className={arrow}
        >
          <ChevronUp className="size-5" />
        </button>
        <button
          type="button"
          aria-label="Next question"
          disabled={!onNext}
          onClick={onNext}
          className={arrow}
        >
          <ChevronDown className="size-5" />
        </button>
      </div>
    </div>
  );
}

export function PoweredBy() {
  return (
    <Link
      href="/"
      prefetch={false}
      className="inline-flex h-11 items-center gap-1.5 rounded-md bg-panel px-2.5 text-xs text-ink shadow ring-1 ring-line sm:h-8"
    >
      <LogoMark className="size-4" /> Powered by{" "}
      <strong className="font-semibold">{APP_NAME}</strong>
    </Link>
  );
}
