import { computePath, nextIndex } from "@/lib/logic";
import { getQuestionType } from "@/question-types/registry";
import { isEmpty } from "@/question-types/shared/validation";
import type { AnswerIn, ErrorDetail, LogicRule, QuestionOut } from "@/types/api";

/**
 * The respondent flow as a small state machine: welcome? → questions → submitting → done.
 * Logic rules pick the next question (ADR-0009); `back` retraces the questions visited.
 */
export interface FlowState {
  questions: QuestionOut[];
  rules: LogicRule[];
  /** The question on screen; -1 is the welcome screen. */
  index: number;
  /** The questions answered before this one, in order; `back` returns to the last. */
  history: number[];
  /** 1 when moving forward, -1 when going back; drives the slide direction. */
  direction: 1 | -1;
  answers: Record<string, unknown>;
  errors: Record<string, string>;
  status: "answering" | "submitting" | "done";
  /** A single choice was picked: move on after a short pause, unless something else happens first. */
  autoAdvance: boolean;
  /** The next screen is still sliding in; input is ignored until it has `arrived`. */
  moving: boolean;
}

export type FlowAction =
  | { type: "answer"; value: unknown; advance?: boolean }
  | { type: "next" }
  | { type: "back" }
  | { type: "arrived" }
  | { type: "submitted" }
  | { type: "failed"; details: ErrorDetail[] };

export const initFlow = (
  questions: QuestionOut[],
  rules: LogicRule[],
  welcome: boolean,
): FlowState => ({
  questions,
  rules,
  index: welcome ? -1 : 0,
  history: [],
  direction: 1,
  answers: {},
  errors: {},
  status: "answering",
  autoAdvance: false,
  moving: false,
});

/** The registry schema's first message, or undefined when the answer is valid. */
export function validate(question: QuestionOut, value: unknown) {
  const result = getQuestionType(question.type).schema(question).safeParse(value);
  return result.success ? undefined : result.error.issues[0]?.message;
}

/** Valid answers only, as the server sees them: logic follows these. */
const validAnswers = ({ questions, answers }: FlowState) =>
  Object.fromEntries(
    questions
      .filter((q) => !isEmpty(answers[q.id]) && !validate(q, answers[q.id]))
      .map((q) => [q.id, answers[q.id]]),
  );

/** The question after the current one, or null when the form ends there. */
const nextOf = (state: FlowState) =>
  nextIndex(state.questions, state.rules, state.index, validAnswers(state));

/** Whether OK on this question submits the form. */
export const isLastStep = (state: FlowState) => state.index >= 0 && nextOf(state) === null;

/** The path as it stands: the questions visited, then where the current answers lead. */
export const pathOf = (state: FlowState) => [
  ...state.history,
  ...computePath(state.questions, state.rules, validAnswers(state), Math.max(state.index, 0)),
];

export const countAnswered = (state: FlowState) => {
  const answers = validAnswers(state);
  return pathOf(state).filter((i) => state.questions[i]!.id in answers).length;
};

/** Only answers on the path are sent; skipped questions keep theirs in case the path returns. */
export const toAnswers = (state: FlowState): AnswerIn[] =>
  pathOf(state)
    .map((i) => state.questions[i]!)
    .filter((q) => !isEmpty(state.answers[q.id]))
    .map((q) => ({ question_id: q.id, value: state.answers[q.id] }));

export function flowReducer(state: FlowState, action: FlowAction): FlowState {
  const question = state.questions[state.index];
  const without = (id: string) =>
    Object.fromEntries(Object.entries(state.errors).filter(([key]) => key !== id));

  const busy = state.status !== "answering" || state.moving;
  const go = (index: number, direction: 1 | -1) => ({
    index,
    direction,
    moving: index !== state.index,
    autoAdvance: false,
  });

  switch (action.type) {
    case "arrived":
      return { ...state, moving: false };
    case "answer": {
      if (!question || busy) return state;
      const answered = {
        ...state,
        answers: { ...state.answers, [question.id]: action.value },
        errors: without(question.id),
      };
      return { ...answered, autoAdvance: Boolean(action.advance) && !isLastStep(answered) };
    }
    case "next": {
      if (busy) return state;
      if (!question) return { ...state, ...go(0, 1) };
      const error = validate(question, state.answers[question.id]);
      if (error) {
        return { ...state, errors: { ...state.errors, [question.id]: error }, autoAdvance: false };
      }
      const moved = { ...state, errors: without(question.id), autoAdvance: false };
      const next = nextOf(moved);
      if (next === null) return { ...moved, status: "submitting" };
      return { ...moved, history: [...state.history, state.index], ...go(next, 1) };
    }
    case "back": {
      const previous = state.history.at(-1);
      if (busy || previous === undefined) return state;
      return { ...state, history: state.history.slice(0, -1), ...go(previous, -1) };
    }
    case "submitted":
      return { ...state, status: "done", direction: 1 };
    case "failed": {
      const errors = { ...state.errors };
      for (const { question_id, message } of action.details) {
        if (question_id) errors[question_id] = message;
      }
      // Back to the first invalid question on the path, as if the respondent had gone back.
      const path = pathOf(state);
      const k = path.findIndex((i) =>
        action.details.some((d) => d.question_id === state.questions[i]!.id),
      );
      if (k < 0) return { ...state, status: "answering" };
      const history = path.slice(0, k);
      return { ...state, status: "answering", errors, history, ...go(path[k]!, -1) };
    }
  }
}
