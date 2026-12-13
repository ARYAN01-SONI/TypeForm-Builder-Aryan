import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";

/**
 * Typeform's question layout: "1 →", the title, the description, then the answer.
 * The respondent flow and the builder's live preview both render it, so they can't drift.
 * Its breakpoint is a container query, so the builder's phone-width preview lays out as a phone.
 */
export function QuestionScreen({
  number,
  title,
  description,
  children,
}: {
  number: number;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-2 text-question @xl:flex-row @xl:gap-3">
      <span className="flex h-6 shrink-0 items-center gap-1 text-base text-answer @xl:mt-1.5">
        {number}
        <ArrowRight className="size-4" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-2xl leading-snug">{title}</div>
        {description && <div className="mt-2 text-lg text-question/70">{description}</div>}
        <div className="mt-8">{children}</div>
      </div>
    </div>
  );
}
