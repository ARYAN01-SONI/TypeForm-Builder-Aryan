import { getQuestionType } from "@/question-types/registry";
import { isEmpty } from "@/question-types/shared/validation";
import type { AnswerIn, ErrorDetail, QuestionOut } from "@/types/api";

/** The respondent flow as a small state machine: welcome? → questions → submitting → done. */
export interface FlowState {
  questions: QuestionOut[];
  /** The question on screen; -1 is the welcome screen. */
  index: number;
  /** 1 when moving forward, -1 when going back; drives the slide direction. */
  direction: 1 | -1;
  answers: Record<string, unknown>;
  errors: Record<string, string>;
  status: "answering" | "submitting" | "done";
  /** A single choice was picked: move on after a short pause, unless something else happens first. */
  autoAdvance: boolean;
}

export type FlowAction =
  | { type: "answer"; value: unknown; advance?: boolean }
  | { type: "next" }
  | { type: "back" }
  | { type: "submitted" }
  | { type: "failed"; details: ErrorDetail[] };

export const initFlow = (questions: QuestionOut[], welcome: boolean): FlowState => ({
  questions,
  index: welcome ? -1 : 0,
  direction: 1,
  answers: {},
  errors: {},
  status: "answering",
  autoAdvance: false,
});

/** The registry schema's first message, or undefined when the answer is valid. */
export function validate(question: QuestionOut, value: unknown) {
  const result = getQuestionType(question.type).schema(question).safeParse(value);
  return result.success ? undefined : result.error.issues[0]?.message;
}

export const countAnswered = ({ questions, answers }: FlowState) =>
  questions.filter((q) => !isEmpty(answers[q.id])).length;

export const toAnswers = ({ questions, answers }: FlowState): AnswerIn[] =>
  questions
    .filter((q) => !isEmpty(answers[q.id]))
    .map((q) => ({ question_id: q.id, value: answers[q.id] }));

export function flowReducer(state: FlowState, action: FlowAction): FlowState {
  const question = state.questions[state.index];
  const isLast = state.index === state.questions.length - 1;
  const without = (id: string) =>
    Object.fromEntries(Object.entries(state.errors).filter(([key]) => key !== id));

  switch (action.type) {
    case "answer":
      if (!question || state.status !== "answering") return state;
      return {
        ...state,
        answers: { ...state.answers, [question.id]: action.value },
        errors: without(question.id),
        autoAdvance: Boolean(action.advance) && !isLast,
      };
    case "next": {
      if (state.status !== "answering") return state;
      if (!question) return { ...state, index: 0, direction: 1 };
      const error = validate(question, state.answers[question.id]);
      if (error) {
        return { ...state, errors: { ...state.errors, [question.id]: error }, autoAdvance: false };
      }
      const moved = { ...state, errors: without(question.id), autoAdvance: false };
      return isLast
        ? { ...moved, status: "submitting" }
        : { ...moved, index: state.index + 1, direction: 1 };
    }
    case "back":
      if (state.status !== "answering" || state.index <= 0) return state;
      return { ...state, index: state.index - 1, direction: -1, autoAdvance: false };
    case "submitted":
      return { ...state, status: "done", direction: 1 };
    case "failed": {
      const errors = { ...state.errors };
      for (const { question_id, message } of action.details) {
        if (question_id) errors[question_id] = message;
      }
      const index = state.questions.findIndex((q) =>
        action.details.some((d) => d.question_id === q.id),
      );
      if (index < 0) return { ...state, status: "answering" };
      return { ...state, status: "answering", errors, index, direction: -1 };
    }
  }
}
