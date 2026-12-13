"use client";

import {
  AnimatePresence,
  LazyMotion,
  MotionConfig,
  domAnimation,
  m,
  useIsPresent,
} from "framer-motion";
import { Volume2, VolumeX } from "lucide-react";
import {
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useState,
  type ReactNode,
  type TouchEvent,
} from "react";
import { CursorGlow, GlassAmbientOrbs } from "@/components/common/cursor-glow";
import { LanguageSwitcher } from "@/components/common/language-switcher";
import { useT } from "@/lib/i18n/i18n-store";
import { themeStyle } from "@/lib/theme";
import { speakText, stopSpeaking } from "@/lib/voice/use-voice";
import type { PublicForm } from "@/types/api";
import { countAnswered, isLastStep, pathOf } from "../flow";
import { useFormFlow } from "../use-form-flow";
import { FlowNav, PoweredBy, ProgressBar } from "./flow-chrome";
import { QuestionStep } from "./question-step";
import { ThankYouScreen, WelcomeScreen } from "./screens";

// Apple-style frosted blur + vertical spring slide transition.
const ease = [0.22, 1, 0.36, 1] as const;
const slide = {
  enter: (direction: number) => ({
    y: direction * 84,
    opacity: 0,
    scale: 0.98,
    filter: "blur(8px)",
  }),
  center: {
    y: 0,
    opacity: 1,
    scale: 1,
    filter: "blur(0px)",
    transition: { duration: 0.42, delay: 0.06, ease },
  },
  exit: (direction: number) => ({
    y: direction * -84,
    opacity: 0,
    scale: 0.98,
    filter: "blur(6px)",
    transition: { duration: 0.28, ease },
  }),
};

export function FormFlow({
  form,
  previewOnly = false,
  embedded = false,
}: {
  form: PublicForm;
  previewOnly?: boolean;
  embedded?: boolean;
}) {
  const welcome = form.settings?.welcome_screen;
  const { state, dispatch } = useFormFlow(form, Boolean(welcome?.title?.trim()), previewOnly);
  const { questions, index, direction, status } = state;
  const question = status === "done" ? undefined : questions[index];
  const isLast = isLastStep(state);
  const answered = countAnswered(state);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const { t, meta } = useT();

  // Read current question or welcome/thank-you screen aloud when Voice Mode is enabled.
  useEffect(() => {
    if (!voiceEnabled) {
      stopSpeaking();
      return;
    }
    if (status === "done") {
      speakText(form.settings?.thank_you_screen?.title || "Thank you for completing this form!");
    } else if (question) {
      speakText(`${question.title}${question.description ? `. ${question.description}` : ""}`);
    } else if (welcome?.title) {
      speakText(welcome.title);
    }
    return () => stopSpeaking();
  }, [voiceEnabled, status, question, welcome, form.settings?.thank_you_screen?.title]);

  /** Progress counts the questions on the respondent's path, not the whole form. */
  const total = pathOf(state).length;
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
    gesture.done ||= canScroll(event.target, event.deltaY, main.current);
    if (gesture.done) return;
    gesture.sum += event.deltaY;
    if (Math.abs(gesture.sum) < 50) return;
    gesture.done = true;
    step(gesture.sum > 0);
  });

  useEffect(() => {
    const element = main.current;
    element?.addEventListener("wheel", onWheel, { passive: false });
    return () => element?.removeEventListener("wheel", onWheel);
  }, []);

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
    <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion="user">
        <main
          dir={meta.dir}
          style={themeStyle(form.theme ?? {})}
          ref={main}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
          className={
            embedded
              ? "relative h-full w-full overflow-hidden bg-form-bg text-question"
              : "relative h-dvh overflow-hidden bg-form-bg text-question"
          }
        >
          {form.theme?.background_color && form.theme.background_color.toLowerCase() !== "#ffffff" && <GlassAmbientOrbs />}
          <CursorGlow color="rgba(4, 69, 175, 0.08)" size={460} />
          {question && <ProgressBar answered={answered} total={total} />}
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
                  <ThankYouScreen screen={form.settings?.thank_you_screen} titleId={titleId} />
                ) : question ? (
                  <QuestionStep
                    question={question}
                    number={index + 1}
                    titleId={titleId}
                    value={state.answers[question.id]}
                    error={state.errors[question.id]}
                    live={live}
                    submitLabel={isLast ? t.submit : t.ok}
                    pending={status === "submitting"}
                    onChange={(value, options) =>
                      dispatch({ type: "answer", value, advance: options?.submit })
                    }
                    onSubmit={next}
                  />
                ) : welcome?.title?.trim() ? (
                  <WelcomeScreen
                    screen={welcome}
                    questionCount={questions.length}
                    titleId={titleId}
                    onStart={next}
                  />
                ) : (
                  <div className="mx-auto max-w-md text-center">
                    <h1 id={titleId} className="text-2xl font-medium">
                      {form.title || "Untitled form"}
                    </h1>
                    <p className="mt-2 text-sm text-question/70">
                      This form doesn&apos;t have any questions yet. Add a question in the builder
                      to test it here.
                    </p>
                  </div>
                )
              }
            </Slide>
          </AnimatePresence>
          {/* Frosted glass footer bar */}
          <footer className="absolute inset-x-0 bottom-0 z-10 flex items-center justify-between gap-3 bg-form-bg/75 px-4 py-3 backdrop-blur-xl sm:pointer-events-none sm:bg-transparent sm:p-6 sm:backdrop-blur-none sm:*:pointer-events-auto">
            <div className="flex flex-wrap items-center gap-2">
              <PoweredBy />
              <button
                type="button"
                onClick={() => setVoiceEnabled((v) => !v)}
                aria-pressed={voiceEnabled}
                title={voiceEnabled ? "Turn off voice read-aloud" : "Read questions aloud"}
                className="inline-flex h-11 items-center gap-1.5 rounded-md bg-panel/85 px-2.5 text-xs font-medium text-ink shadow ring-1 ring-line backdrop-blur-md transition hover:bg-panel sm:h-8"
              >
                {voiceEnabled ? (
                  <Volume2 className="size-3.5 text-answer" />
                ) : (
                  <VolumeX className="size-3.5 text-ink-muted" />
                )}
                <span className="hidden sm:inline">{voiceEnabled ? t.voiceOn : t.voiceOff}</span>
              </button>
              <LanguageSwitcher />
            </div>
            {question && (
              <FlowNav
                answered={answered}
                total={total}
                onBack={state.history.length > 0 ? back : undefined}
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
  error?: string;
  onArrived: () => void;
  children: (screen: { live: boolean; titleId: string }) => ReactNode;
}) {
  const isPresent = useIsPresent();
  const live = isPresent && ready;
  const titleId = useId();
  const ref = useRef<HTMLElement>(null);

  const arrive = useEffectEvent(onArrived);
  useEffect(() => {
    if (ready) return;
    const timer = setTimeout(arrive, 700);
    return () => clearTimeout(timer);
  }, [ready]);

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
      <div className="@container px-6 pt-[max(5rem,28dvh)] pb-28 sm:px-10">
        {children({ live, titleId })}
      </div>
    </m.section>
  );
}

function caretAtEdge(target: HTMLElement, up: boolean) {
  if (!(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement)) return true;
  if (target.role === "combobox") return true;
  const { selectionStart: start, selectionEnd: end, value } = target;
  if (start === null) return true;
  return up ? end === 0 : start === value.length;
}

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
