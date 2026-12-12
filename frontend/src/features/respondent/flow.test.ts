import { describe, expect, it } from "vitest";
import type { LogicRule, QuestionOut } from "@/types/api";
import {
  countAnswered,
  flowReducer,
  initFlow,
  isLastStep,
  pathOf,
  toAnswers,
  type FlowAction,
  type FlowState,
} from "./flow";

const question = (id: string, overrides: Partial<QuestionOut> = {}): QuestionOut => ({
  id,
  type: "short_text",
  title: id,
  description: null,
  required: false,
  position: 0,
  properties: { max_length: null },
  options: [],
  ...overrides,
});

const questions = [
  question("name", { required: true }),
  question("email", { type: "email", properties: {} }),
  question("happy", { type: "yes_no", required: true, properties: {} }),
];

/** Applies the actions, letting each screen finish sliding in. */
const play = (start: FlowState, actions: FlowAction[]) =>
  actions.reduce(
    (state, action) => flowReducer(flowReducer(state, action), { type: "arrived" }),
    start,
  );
const run = (...actions: FlowAction[]) => play(initFlow(questions, [], false), actions);

describe("flowReducer", () => {
  it("starts on the welcome screen only when there is one", () => {
    expect(initFlow(questions, [], true).index).toBe(-1);
    expect(flowReducer(initFlow(questions, [], true), { type: "next" })).toMatchObject({
      index: 0,
    });
    expect(initFlow(questions, [], false).index).toBe(0);
  });

  it("moves next and back with the slide direction", () => {
    const forward = run({ type: "answer", value: "Ada" }, { type: "next" });
    expect(forward).toMatchObject({ index: 1, direction: 1 });
    expect(flowReducer(forward, { type: "back" })).toMatchObject({ index: 0, direction: -1 });
    expect(run({ type: "back" }).index).toBe(0);
  });

  it("ignores input until the next question has slid in", () => {
    const moving = flowReducer(run({ type: "answer", value: "Ada" }), { type: "next" });
    expect(moving).toMatchObject({ index: 1, moving: true });
    for (const action of [
      { type: "next" },
      { type: "back" },
      { type: "answer", value: "x" },
    ] as const) {
      expect(flowReducer(moving, action)).toBe(moving);
    }
    const arrived = flowReducer(moving, { type: "arrived" });
    expect(flowReducer(arrived, { type: "next" })).toMatchObject({ index: 2, moving: true });
  });

  it("counts only valid answers as answered", () => {
    expect(countAnswered(run({ type: "answer", value: "Ada" }))).toBe(1);
    const atEmail = run({ type: "answer", value: "Ada" }, { type: "next" });
    expect(countAnswered(flowReducer(atEmail, { type: "answer", value: "nope" }))).toBe(1);
  });

  it("blocks an invalid required answer and clears the error on change", () => {
    const blocked = run({ type: "next" });
    expect(blocked).toMatchObject({ index: 0, errors: { name: "Please fill this in." } });
    expect(flowReducer(blocked, { type: "answer", value: "A" }).errors).toEqual({});
  });

  it("blocks an invalid optional answer but skips an empty one", () => {
    const atEmail = run({ type: "answer", value: "Ada" }, { type: "next" });
    const bad = [{ type: "answer", value: "nope" }, { type: "next" }] as const;
    expect(bad.reduce(flowReducer, atEmail)).toMatchObject({
      index: 1,
      errors: { email: "Hmm, that email doesn't look right." },
    });
    expect(flowReducer(atEmail, { type: "next" }).index).toBe(2);
  });

  it("flags auto-advance for a picked choice, except on the last question", () => {
    const picked = run({ type: "answer", value: "Ada", advance: true });
    expect(picked.autoAdvance).toBe(true);
    expect(flowReducer(picked, { type: "next" })).toMatchObject({ index: 1, autoAdvance: false });
    expect(flowReducer(picked, { type: "answer", value: "Ad" }).autoAdvance).toBe(false);

    const last = run({ type: "answer", value: "Ada" }, { type: "next" }, { type: "next" });
    expect(flowReducer(last, { type: "answer", value: true, advance: true }).autoAdvance).toBe(
      false,
    );
  });

  it("submits from the last question, then shows the thank-you screen", () => {
    const submitting = run(
      { type: "answer", value: "Ada" },
      { type: "next" },
      { type: "next" },
      { type: "answer", value: false },
      { type: "next" },
    );
    expect(submitting).toMatchObject({ index: 2, status: "submitting" });
    expect(toAnswers(submitting)).toEqual([
      { question_id: "name", value: "Ada" },
      { question_id: "happy", value: false },
    ]);
    expect(countAnswered(submitting)).toBe(2);
    expect(flowReducer(submitting, { type: "back" })).toBe(submitting);
    expect(flowReducer(submitting, { type: "submitted" }).status).toBe("done");
  });

  it("maps a server 422 to the first invalid question", () => {
    const submitting = run(
      { type: "answer", value: "Ada" },
      { type: "next" },
      { type: "answer", value: "ada@example.com" },
      { type: "next" },
      { type: "answer", value: true },
      { type: "next" },
    );
    const failed = flowReducer(submitting, {
      type: "failed",
      details: [
        { question_id: "happy", message: "Please choose Yes or No.", field: null },
        { question_id: "email", message: "Please enter a valid email.", field: null },
      ],
    });
    expect(failed).toMatchObject({
      status: "answering",
      index: 1,
      history: [0],
      direction: -1,
      errors: { email: "Please enter a valid email.", happy: "Please choose Yes or No." },
    });
  });

  it("stays put on a network error", () => {
    const submitting = { ...run(), index: 2, history: [0, 1], status: "submitting" as const };
    expect(flowReducer(submitting, { type: "failed", details: [] })).toMatchObject({
      status: "answering",
      index: 2,
    });
  });
});

describe("flowReducer with logic", () => {
  // plan → why → team → extra. "Pro" skips "why"; a team over 10 ends the form.
  const plan = question("plan", {
    type: "multiple_choice",
    properties: { allow_multiple: false },
    options: [
      { id: "free", label: "Free", position: 0 },
      { id: "pro", label: "Pro", position: 1 },
    ],
  });
  const branching = [
    plan,
    question("why", { required: true }),
    question("team", { type: "number", properties: { min: null, max: null } }),
    question("extra"),
  ];
  const rule = (
    source: string,
    op: LogicRule["op"],
    value: LogicRule["value"],
    target: string | null,
  ) =>
    ({ id: source + op, question_id: source, op, value, target_question_id: target }) as LogicRule;
  const rules = [rule("plan", "is", "pro", "team"), rule("team", "gt", 10, null)];
  const start = () => initFlow(branching, rules, false);
  const answer = (value: unknown): FlowAction => ({ type: "answer", value });
  const next: FlowAction = { type: "next" };

  it("jumps to the rule's target, and back returns to where it jumped from", () => {
    const jumped = play(start(), [answer(["pro"]), next]);
    expect(jumped).toMatchObject({ index: 2, history: [0], direction: 1 });
    expect(play(jumped, [{ type: "back" }])).toMatchObject({ index: 0, history: [] });
  });

  it("ends the form when a rule says End", () => {
    const atTeam = play(start(), [answer(["pro"]), next, answer(11)]);
    expect(isLastStep(atTeam)).toBe(true);
    const submitting = play(atTeam, [next]);
    expect(submitting).toMatchObject({ status: "submitting", index: 2 });
    expect(toAnswers(submitting)).toEqual([
      { question_id: "plan", value: ["pro"] },
      { question_id: "team", value: 11 },
    ]);
  });

  it("does not auto-advance a pick that ends the form", () => {
    const endOnPro = [rule("plan", "is", "pro", null)];
    const picked = play(initFlow(branching, endOnPro, false), [
      { type: "answer", value: ["pro"], advance: true },
    ]);
    expect(picked.autoAdvance).toBe(false);
    expect(isLastStep(picked)).toBe(true);
  });

  it("counts progress along the current path", () => {
    const fresh = start();
    expect([countAnswered(fresh), pathOf(fresh).length]).toEqual([0, 4]);
    const pro = play(fresh, [answer(["pro"])]);
    expect([countAnswered(pro), pathOf(pro).length]).toEqual([1, 3]);
    const big = play(pro, [next, answer(20)]);
    expect([countAnswered(big), pathOf(big)]).toEqual([2, [0, 2]]);
  });

  it("follows a changed earlier answer and drops answers left off the path", () => {
    const long = play(start(), [answer(["free"]), next, answer("Too pricey"), next, answer(3)]);
    expect(long).toMatchObject({ index: 2, history: [0, 1] });
    const changed = play(long, [{ type: "back" }, { type: "back" }, answer(["pro"]), next]);
    expect(changed).toMatchObject({ index: 2, history: [0] });
    expect(changed.answers.why).toBe("Too pricey"); // kept, in case the path comes back
    expect(toAnswers(changed)).toEqual([
      { question_id: "plan", value: ["pro"] },
      { question_id: "team", value: 3 },
    ]);
    expect(pathOf(changed)).toEqual([0, 2, 3]);
  });
});
