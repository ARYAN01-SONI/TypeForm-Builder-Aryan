"use client";

import {
  AnimatePresence,
  LazyMotion,
  MotionConfig,
  domAnimation,
  m,
  useIsPresent,
} from "framer-motion";
import {
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  type CSSProperties,
  type ReactNode,
  type TouchEvent,
} from "react";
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
  /** ↓ / ↑, a wheel step or a swipe. ↓ never submits; that takes Enter or the button. */
  const step = (down: boolean) => {
    if (status === "done") return;
    if (!down) back();
    else if (!isLast) next();
  };

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    const modified = event.metaKey || event.ctrlKey || event.altKey;
    if (event.defaultPrevented || event.repeat || modified || status === "done") return;
    const target = event.target as HTMLElement;
    const up = event.key === "ArrowUp";
    if (event.key === "Enter" && !event.shiftKey) {
      if (target.closest("input, textarea, button, a")) return;
      next();
    } else if ((up || event.key === "ArrowDown") && caretAtEdge(target, up)) {
      step(!up);
    } else return;
    event.preventDefault();
  });

  useEffect(() => {
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // One wheel gesture (events less than 200 ms apart, trackpad inertia included) is one step.
  const main = useRef<HTMLElement>(null);
  const wheel = useRef({ last: 0, sum: 0, done: false });
  const onWheel = useEffectEvent((event: WheelEvent) => {
    const gesture = wheel.current;
    if (event.timeStamp - gesture.last > 200) Object.assign(gesture, { sum: 0, done: false });
    gesture.last = event.timeStamp;
    // A gesture that scrolls something (a long answer, the open list) never changes question.
    gesture.done ||= canScroll(event.target, event.deltaY, main.current);
    if (gesture.done) return;
    gesture.sum += event.deltaY;
    if (Math.abs(gesture.sum) < 50) return;
    gesture.done = true;
    step(gesture.sum > 0);
  });

  // Not passive, so the check above runs before the browser scrolls anything.
  useEffect(() => {
    const element = main.current;
    element?.addEventListener("wheel", onWheel, { passive: false });
    return () => element?.removeEventListener("wheel", onWheel);
  }, []);

  // A vertical swipe is one step, unless it could scroll something that way.
  const swipe = useRef({ x: 0, y: 0, up: false, down: false });
  const onTouchStart = (event: TouchEvent<HTMLElement>) => {
    const { clientX: x = 0, clientY: y = 0 } = event.touches[0] ?? {};
    const { target, currentTarget } = event;
    const up = canScroll(target, -1, currentTarget);
    swipe.current = { x, y, up, down: canScroll(target, 1, currentTarget) };
  };
  const onTouchEnd = (event: TouchEvent<HTMLElement>) => {
    const { clientX = 0, clientY = 0 } = event.changedTouches[0] ?? {};
    const { x, y, up, down } = swipe.current;
    const dy = y - clientY;
    if (Math.abs(dy) < 60 || Math.abs(dy) < Math.abs(x - clientX)) return;
    if (!(dy > 0 ? down : up)) step(dy > 0);
  };

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <main
          style={themeStyle(form.theme)}
          ref={main}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
          className="relative h-dvh overflow-hidden bg-form-bg text-question"
        >
          {question && <ProgressBar answered={answered} total={questions.length} />}
          <AnimatePresence initial={false} custom={direction}>
            <Slide
              key={status === "done" ? "done" : (question?.id ?? "welcome")}
              direction={direction}
              ready={!state.moving}
              error={question && state.errors[question.id]}
              onArrived={() => dispatch({ type: "arrived" })}
            >
              {({ live, titleId }) =>
                status === "done" ? (
                  <ThankYouScreen
                    screen={form.settings.thank_you_screen as ScreenText}
                    titleId={titleId}
                  />
                ) : question ? (
                  <QuestionStep
                    question={question}
                    number={index + 1}
                    titleId={titleId}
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
                  welcome && (
                    <WelcomeScreen
                      screen={welcome}
                      questionCount={questions.length}
                      titleId={titleId}
                      onStart={next}
                    />
                  )
                )
              }
            </Slide>
          </AnimatePresence>
          {/* Solid on phones so it never covers content; floating over the page on larger screens. */}
          <footer className="absolute inset-x-0 bottom-0 z-10 flex items-center justify-between gap-3 bg-form-bg px-4 py-3 sm:pointer-events-none sm:bg-transparent sm:p-6 sm:*:pointer-events-auto">
            <PoweredBy />
            {question && (
              <FlowNav
                answered={answered}
                total={questions.length}
                onBack={index > 0 ? back : undefined}
                onNext={isLast ? undefined : next}
              />
            )}
          </footer>
        </main>
      </MotionConfig>
    </LazyMotion>
  );
}

/**
 * One full-screen step. Its input stays read-only until it has slid in (`ready`), so a quick
 * second Enter can't skip the question; a screen sliding out is inert.
 */
function Slide({
  direction,
  ready,
  error,
  onArrived,
  children,
}: {
  direction: number;
  ready: boolean;
  /** A new error refocuses the field (clicking OK leaves focus on a button that goes away). */
  error?: string;
  onArrived: () => void;
  children: (screen: { live: boolean; titleId: string }) => ReactNode;
}) {
  const isPresent = useIsPresent();
  const live = isPresent && ready;
  const titleId = useId();
  const ref = useRef<HTMLElement>(null);

  // Arrive anyway if the slide can't run, e.g. in a background tab where animation frames pause.
  const arrive = useEffectEvent(onArrived);
  useEffect(() => {
    if (ready) return;
    const timer = setTimeout(arrive, 700);
    return () => clearTimeout(timer);
  }, [ready]);

  // Once live (or on an error), focus the answer field, or the screen so shortcuts and Enter work.
  useEffect(() => {
    const screen = ref.current;
    if (!live || !screen || screen.contains(document.activeElement)) return;
    const field = screen.querySelector<HTMLElement>(
      "input:not([readonly]), textarea:not([readonly])",
    );
    (field ?? screen).focus({ preventScroll: true });
  }, [live, error]);

  return (
    <m.section
      ref={ref}
      tabIndex={-1}
      inert={!isPresent}
      aria-labelledby={titleId}
      custom={direction}
      variants={slide}
      initial="enter"
      animate="center"
      exit="exit"
      onAnimationComplete={(definition) => definition === "center" && onArrived()}
      className="absolute inset-0 overflow-y-auto outline-none"
    >
      {/* A fixed top, not centred, so an error or an open list never shifts the question. */}
      <div className="@container px-6 pt-[max(5rem,28dvh)] pb-28 sm:px-10">
        {children({ live, titleId })}
      </div>
    </m.section>
  );
}

/** ↑/↓ in a text field only change question once the caret is already at the start/end. */
function caretAtEdge(target: HTMLElement, up: boolean) {
  if (!(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement)) return true;
  if (target.role === "combobox") return true; // the dropdown handles the arrows it needs
  const { selectionStart: start, selectionEnd: end, value } = target;
  if (start === null) return true; // email fields don't expose the caret
  return up ? end === 0 : start === value.length;
}

/**
 * Whether a wheel/swipe belongs to something else: an open dropdown, an overflowing list or text
 * field (even at its end), or the screen itself until its edge.
 */
function canScroll(target: EventTarget | null, delta: number, root: Element | null) {
  if (root?.querySelector('[role="combobox"][aria-expanded="true"]')) return true;
  for (let el = target as Element | null; el && el !== root; el = el.parentElement) {
    const overflow = el.scrollHeight - el.clientHeight;
    if (overflow < 1 || !/auto|scroll/.test(getComputedStyle(el).overflowY)) continue;
    if (el.matches('[role="listbox"], textarea')) return true;
    if ((delta > 0 ? overflow - el.scrollTop : el.scrollTop) > 1) return true;
  }
  return false;
}
