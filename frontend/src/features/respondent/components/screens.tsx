import { m } from "framer-motion";
import { Check, Clock } from "lucide-react";
import Link from "next/link";
import { APP_NAME } from "@/lib/constants";
import { SubmitContext, SubmitRow } from "@/question-types/shared/submit-row";

/** `settings.welcome_screen` / `settings.thank_you_screen`, as the creator wrote them. */
export interface ScreenText {
  title?: string;
  description?: string;
  button_label?: string;
}

/** Typeform's estimate: about 10 seconds per question, at least a minute. */
const minutes = (questions: number) => Math.max(1, Math.round(questions / 6));

export function WelcomeScreen({
  screen,
  questionCount,
  titleId,
  onStart,
}: {
  screen: ScreenText;
  questionCount: number;
  titleId: string;
  onStart: () => void;
}) {
  const takes = minutes(questionCount);
  return (
    <div className="mx-auto max-w-2xl text-center">
      <h1 id={titleId} className="text-3xl leading-tight font-medium sm:text-4xl">
        {screen.title}
      </h1>
      {screen.description && (
        <p className="mt-3 text-lg text-question/70 sm:text-xl">{screen.description}</p>
      )}
      <SubmitContext value={{ label: screen.button_label || "Start", pending: false }}>
        <SubmitRow interactive onSubmit={onStart} className="mt-8 justify-center" />
      </SubmitContext>
      <p className="mt-4 inline-flex items-center gap-1.5 text-sm text-question/70">
        <Clock className="size-4" aria-hidden />
        Takes {takes} {takes === 1 ? "minute" : "minutes"}
      </p>
    </div>
  );
}

export function ThankYouScreen({ screen, titleId }: { screen?: ScreenText; titleId: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <m.div
        initial={{ scale: 0.4, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 16, delay: 0.25 }}
        className="mx-auto mb-8 grid size-20 place-items-center rounded-full bg-answer text-button-text"
      >
        <Check className="size-10" strokeWidth={3} aria-hidden />
      </m.div>
      <h1 id={titleId} className="text-3xl leading-tight font-medium sm:text-5xl">
        {screen?.title || "Thanks for completing this form"}
      </h1>
      {screen?.description && (
        <p className="mt-4 text-lg text-question/70 sm:text-xl">{screen.description}</p>
      )}
      <Link
        href="/workspace"
        prefetch={false}
        className="mt-12 inline-flex h-11 items-center rounded-full bg-button px-6 font-semibold text-button-text shadow-sm transition hover:brightness-110"
      >
        Make your own form with {APP_NAME}
      </Link>
    </div>
  );
}
