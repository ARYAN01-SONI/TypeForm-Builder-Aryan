/** The same cases as the backend's tests/unit/test_logic_path.py. */
import { describe, expect, it } from "vitest";
import type { LogicOp, QuestionOut } from "@/types/api";
import { computePath, ruleMatches } from "./logic";

const questions = ["c", "r", "y", "n", "t", "e"].map((id) => ({ id }) as QuestionOut);

const rule = (source: string, op: LogicOp, value: unknown, target: string | null) => ({
  question_id: source,
  op,
  value: value as string | number | boolean | null,
  target_question_id: target,
});

// c: multiple choice (multi-select) · r: rating · y: yes/no · n: number · t, e: text
const rules = [
  rule("c", "is", "o1", "n"),
  rule("c", "is_not", "o2", "y"),
  rule("r", "lte", 2, null),
  rule("r", "gte", 4, "t"),
  rule("r", "gte", 3, "e"),
  rule("y", "is", true, "e"),
  rule("n", "gt", 10, "e"),
  rule("t", "always", null, null),
];

const cases: [Record<string, unknown>, string][] = [
  [{}, "c r y n t"], // nothing matches an empty answer except `always`
  [{ c: ["o1"] }, "c n t"],
  [{ c: ["o2", "o1"] }, "c n t"], // "is" on a multi-select means "includes"
  [{ c: ["o3"] }, "c y n t"], // is_not
  [{ c: ["o2"], r: 1 }, "c r"], // End
  [{ c: ["o2"], r: 5 }, "c r t"], // first match wins (gte 4 before gte 3)
  [{ c: ["o2"], r: 3 }, "c r e"],
  [{ y: true }, "c r y e"],
  [{ y: false }, "c r y n t"],
  [{ c: ["o1"], n: 11 }, "c n e"],
  [{ c: ["o1"], n: 10 }, "c n t"],
  [{ c: ["o3"], y: true, n: 50 }, "c y e"], // n is off the path
];

describe("computePath", () => {
  it.each(cases)("%j → %s", (answers, path) => {
    const ids = computePath(questions, rules, answers).map((i) => questions[i]!.id);
    expect(ids).toEqual(path.split(" "));
  });

  it("is every question without rules", () => {
    expect(computePath(questions, [], {})).toEqual([0, 1, 2, 3, 4, 5]);
    expect(computePath([], rules, {})).toEqual([]);
  });

  it("starts from a given question", () => {
    expect(computePath(questions, rules, { r: 1 }, 1)).toEqual([1]);
  });
});

describe("ruleMatches", () => {
  it.each([
    ["eq", 3, 3, true],
    ["neq", 3, 3, false],
    ["lt", 3, 2.5, true],
    ["lte", 3, 3, true],
    ["gt", 3, 3, false],
    ["gte", 3, 3, true],
    ["is", "a", ["a"], true],
    ["is_not", "a", ["a", "b"], false],
    ["is", false, false, true],
    ["is_not", "a", undefined, false],
    ["always", null, undefined, true],
  ] as const)("%s %j on %j → %s", (op, value, answer, expected) => {
    expect(ruleMatches(rule("q", op, value, null), answer)).toBe(expected);
  });
});
