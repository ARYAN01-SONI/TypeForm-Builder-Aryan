"use client";

import {
  AnimatePresence,
  LazyMotion,
  MotionConfig,
  domAnimation,
  m,
  useIsPresent,
} from "framer-motion";
import { useEffect, useEffectEvent, useRef, type CSSProperties, type ReactNode } from "react";
import type { PublicForm } from "@/types/api";
import { countAnswered } from "../flow";
import { useFormFlow } from "../use-form-flow";
import { FlowNav, PoweredBy, ProgressBar } from "./flow-chrome";
import { QuestionStep } from "./question-step";
import { ThankYouScreen, WelcomeScreen, type ScreenText } from "./screens";

// Typeform-like: the old screen slides up and fades out while the next rises from below.
const ease = [0.22, 1, 0.36, 1] as const;
const slide = {
  enter: (direction: number) => ({ y: direction * 100, opacity: 0 }),
  center: { y: 0, opacity: 1, transition: { duration: 0.4, delay: 0.08, ease } },
  exit: (direction: number) => ({
    y: direction * -100,
    opacity: 0,
    transition: { duration: 0.3, ease },
  }),
};

const THEME_VARS: Record<string, string> = {
  background_color: "--form-bg",
  question_color: "--form-question",
  answer_color: "--form-answer",
  button_color: "--form-button",
  button_text_color: "--form-button-text",
};

const themeStyle = (theme: PublicForm["theme"]) =>
  Object.fromEntries(
    Object.entries(THEME_VARS).flatMap(([key, cssVar]) =>
      typeof theme[key] === "string" ? [[cssVar, theme[key]]] : [],
    ),
  ) as CSSProperties;

export function FormFlow({ form }: { form: PublicForm }) {
  const welcome = form.settings.welcome_screen as ScreenText | undefined;
  const { state, dispatch } = useFormFlow(form, Boolean(welcome?.title));
  const { questions, index, direction, status } = state;
  const question = status === "done" ? undefined : questions[index];
  const isLast = index === questions.length - 1;
  const answered = countAnswered(state);
  const next = () => dispatch({ type: "next" });
  const back = () => dispatch({ type: "back" });

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    const modified = event.metaKey || event.ctrlKey || event.altKey;
    if (event.defaultPrevented || event.repeat || modified || status === "done") return;
    const target = event.target as HTMLElement;
    const up = event.key === "ArrowUp";
    if (event.key === "Enter" && !event.shiftKey) {
      if (target.closest("input, textarea, button, a")) return;
      next();
    } else if ((up || event.key === "ArrowDown") && caretAtEdge(target, up)) {
      if (up) back();
      else if (!isLast) next();
    } else return;
    event.preventDefault();
  });

  useEffect(() => {
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <main
          style={themeStyle(form.theme)}
          className="relative h-dvh overflow-hidden bg-form-bg text-question"
        >
          {question && <ProgressBar answered={answered} total={questions.length} />}
          <AnimatePresence initial={false} custom={direction}>
            <Slide
              key={status === "done" ? "done" : (question?.id ?? "welcome")}
              direction={direction}
            >
              {(live) =>
                status === "done" ? (
                  <ThankYouScreen screen={form.settings.thank_you_screen as ScreenText} />
                ) : question ? (
                  <QuestionStep
                    question={question}
                    number={index + 1}
                    value={state.answers[question.id]}
                    error={state.errors[question.id]}
                    live={live}
                    submitLabel={isLast ? "Submit" : "OK"}
                    pending={status === "submitting"}
                    onChange={(value, options) =>
                      dispatch({ type: "answer", value, advance: options?.submit })
                    }
                    onSubmit={next}
                  />
                ) : (
                  welcome && <WelcomeScreen screen={welcome} onStart={next} />
                )
              }
            </Slide>
          </AnimatePresence>
          <PoweredBy />
          {question && (
            <FlowNav
              answered={answered}
              total={questions.length}
              onBack={index > 0 ? back : undefined}
              onNext={isLast ? undefined : next}
            />
          )}
        </main>
      </MotionConfig>
    </LazyMotion>
  );
}

/** One full-screen step. A screen that is sliding out is inert and renders its input read-only. */
function Slide({
  direction,
  children,
}: {
  direction: number;
  children: (live: boolean) => ReactNode;
}) {
  const live = useIsPresent();
  const ref = useRef<HTMLElement>(null);

  // After the slide, focus the answer field, or the screen itself so shortcuts and Enter work.
  const focus = () => {
    const screen = ref.current;
    if (!screen || screen.contains(document.activeElement)) return;
    const field = screen.querySelector<HTMLElement>(
      "input:not([readonly]), textarea:not([readonly])",
    );
    (field ?? screen).focus({ preventScroll: true });
  };

  return (
    <m.section
      ref={ref}
      tabIndex={-1}
      inert={!live}
      custom={direction}
      variants={slide}
      initial="enter"
      animate="center"
      exit="exit"
      onAnimationComplete={(definition) => definition === "center" && focus()}
      className="absolute inset-0 flex overflow-y-auto outline-none"
    >
      <div className="m-auto w-full px-6 pt-16 pb-28 sm:px-10">{children(live)}</div>
    </m.section>
  );
}

/** ↑/↓ in a text field only change question once the caret is already at the start/end. */
function caretAtEdge(target: HTMLElement, up: boolean) {
  if (!(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement)) return true;
  const { selectionStart: start, selectionEnd: end, value } = target;
  if (start === null) return true; // email fields don't expose the caret
  return up ? end === 0 : start === value.length;
}
