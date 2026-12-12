import { Clock } from "lucide-react";
import Link from "next/link";
import {
  ENDING_DEFAULTS,
  EndingScreen,
  endingButtonClass,
} from "@/components/common/ending-screen";
import { SubmitContext, SubmitRow } from "@/question-types/shared/submit-row";
import type { ThankYouScreenText, WelcomeScreenText } from "@/types/api";

/** Typeform's estimate: about 10 seconds per question, at least a minute. */
const minutes = (questions: number) => Math.max(1, Math.ceil(questions / 6));

export function WelcomeScreen({
  screen,
  questionCount,
  titleId,
  onStart,
}: {
  screen: WelcomeScreenText;
  questionCount: number;
  titleId: string;
  onStart: () => void;
}) {
  const takes = minutes(questionCount);
  return (
    <div className="mx-auto max-w-2xl text-center">
      <h1 id={titleId} className="text-3xl leading-tight font-medium sm:text-4xl">
        {screen.title?.trim()}
      </h1>
      {screen.description?.trim() && (
        <p className="mt-3 text-lg text-question/70 sm:text-xl">{screen.description}</p>
      )}
      <SubmitContext value={{ label: screen.button_label?.trim() || "Start", pending: false }}>
        <SubmitRow interactive onSubmit={onStart} className="mt-8 justify-center" />
      </SubmitContext>
      <p className="mt-4 inline-flex items-center gap-1.5 text-sm text-question/70">
        <Clock className="size-4" aria-hidden />
        Takes {takes} {takes === 1 ? "minute" : "minutes"}
      </p>
    </div>
  );
}

export function ThankYouScreen({
  screen,
  titleId,
}: {
  screen?: ThankYouScreenText | null;
  titleId: string;
}) {
  return (
    <EndingScreen
      titleId={titleId}
      title={screen?.title?.trim() || ENDING_DEFAULTS.title}
      description={screen?.description?.trim()}
      button={
        <Link
          href={screen?.button_url?.trim() || ENDING_DEFAULTS.buttonUrl}
          prefetch={false}
          className={endingButtonClass}
        >
          {screen?.button_text?.trim() || ENDING_DEFAULTS.buttonText}
        </Link>
      }
    />
  );
}
