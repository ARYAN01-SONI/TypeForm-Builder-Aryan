/**
 * Logic jumps (ADR-0009), mirroring the backend's `services/logic_service.py`: the same rules
 * give the same path on both sides, and the tests share their cases.
 */
import type { LogicOp, LogicRule, QuestionOut, QuestionType } from "@/types/api";

type Rule = Pick<LogicRule, "question_id" | "op" | "value" | "target_question_id">;

const CHOICE: LogicOp[] = ["is", "is_not"];
const NUMBER: LogicOp[] = ["eq", "neq", "lt", "lte", "gt", "gte"];
/** Conditions per type. `always` works on every type; text types have no conditions. */
export const CONDITIONS: Partial<Record<QuestionType, LogicOp[]>> = {
  multiple_choice: CHOICE,
  dropdown: CHOICE,
  yes_no: ["is"],
  number: NUMBER,
  rating: NUMBER,
};

const COMPARE: Record<string, (a: number, b: number) => boolean> = {
  eq: (a, b) => a === b,
  neq: (a, b) => a !== b,
  lt: (a, b) => a < b,
  lte: (a, b) => a <= b,
  gt: (a, b) => a > b,
  gte: (a, b) => a >= b,
};

/** Whether a rule applies to a (valid) answer. Only `always` matches an empty answer. */
export function ruleMatches(rule: Rule, answer: unknown): boolean {
  if (rule.op === "always") return true;
  if (answer === undefined || answer === null) return false;
  if (rule.op === "is" || rule.op === "is_not") {
    // On a multi-select answer, "is" means "includes".
    const hit = Array.isArray(answer) ? answer.includes(rule.value) : answer === rule.value;
    return hit === (rule.op === "is");
  }
  return typeof answer === "number" && COMPARE[rule.op]!(answer, rule.value as number);
}

/** The index after question `index`: its first matching rule's target, else the next one; null is End. */
export function nextIndex(
  questions: QuestionOut[],
  rules: Rule[],
  index: number,
  answers: Record<string, unknown>,
): number | null {
  const id = questions[index]?.id;
  const rule = rules.find((r) => r.question_id === id && ruleMatches(r, answers[r.question_id]));
  if (rule?.target_question_id === null) return null;
  const next = rule
    ? // Targets are always later questions, so a path always ends.
      Math.max(
        questions.findIndex((q) => q.id === rule.target_question_id),
        index + 1,
      )
    : index + 1;
  return next < questions.length ? next : null;
}

/** The question indices a respondent sees from `from` on, given the answers. */
export function computePath(
  questions: QuestionOut[],
  rules: Rule[],
  answers: Record<string, unknown>,
  from = 0,
): number[] {
  const path: number[] = [];
  for (let i: number | null = from; i !== null && i < questions.length;) {
    path.push(i);
    i = nextIndex(questions, rules, i, answers);
  }
  return path;
}
