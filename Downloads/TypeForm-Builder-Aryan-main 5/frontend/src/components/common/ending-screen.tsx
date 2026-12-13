import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { APP_NAME } from "@/lib/constants";

/** What the thank-you screen shows for the fields the creator left empty. */
export const ENDING_DEFAULTS = {
  title: "Thanks for completing this form",
  buttonText: `Make your own form with ${APP_NAME}`,
  buttonUrl: "/workspace",
};

export const endingButtonClass =
  "inline-flex h-11 items-center rounded-full bg-button px-6 font-semibold text-button-text shadow-sm transition hover:brightness-110";

/**
 * Typeform's ending: a tick, the title, the description and a button. The respondent flow and
 * the builder's canvas both render it, so they can't drift.
 */
export function EndingScreen({
  titleId,
  title,
  description,
  button,
}: {
  titleId?: string;
  title: ReactNode;
  description?: ReactNode;
  button: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <div className="mx-auto mb-8 grid size-20 animate-pop place-items-center rounded-full bg-button text-button-text">
        <Check className="size-10" strokeWidth={3} aria-hidden />
      </div>
      <h1 id={titleId} className="text-3xl leading-tight font-medium @xl:text-5xl">
        {title}
      </h1>
      {description && (
        <div className="mt-4 text-lg text-question/70 @xl:text-xl">{description}</div>
      )}
      <div className="mt-12">{button}</div>
    </div>
  );
}
