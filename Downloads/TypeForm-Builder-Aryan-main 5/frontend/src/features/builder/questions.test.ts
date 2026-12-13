import { describe, expect, it } from "vitest";
import { newOption } from "@/question-types/shared/options";
import type { QuestionOut } from "@/types/api";
import {
  insertAt,
  mergeEdits,
  moveQuestion,
  orderBy,
  rememberOptionIds,
  toUpdate,
} from "./questions";

const q = (id: string, position = 0): QuestionOut => ({
  id,
  type: "short_text",
  title: id,
  description: null,
  required: false,
  position,
  properties: {},
  options: [],
});
const list = (...ids: string[]) => ids.map(q);
const ids = (questions: QuestionOut[]) => questions.map((x) => `${x.id}${x.position}`).join(" ");

describe("mergeEdits", () => {
  it("lets later fields win but merges properties key by key", () => {
    expect(
      mergeEdits(
        { title: "a", properties: { steps: 7 } },
        { title: "b", required: true, properties: { shape: "heart" } },
      ),
    ).toEqual({ title: "b", required: true, properties: { steps: 7, shape: "heart" } });
  });
});

describe("reordering", () => {
  it("moves a question and renumbers positions", () => {
    expect(ids(moveQuestion(list("a", "b", "c"), "a", "c")!)).toBe("b0 c1 a2");
    expect(ids(moveQuestion(list("a", "b", "c"), "c", "a")!)).toBe("c0 a1 b2");
  });

  it("returns null when nothing moves", () => {
    expect(moveQuestion(list("a", "b"), "a", "a")).toBeNull();
    expect(moveQuestion(list("a", "b"), "a", "zzz")).toBeNull();
  });

  it("restores an order, keeping unknown questions last", () => {
    expect(ids(orderBy(list("c", "new", "a", "b"), ["a", "b", "c"]))).toBe("a0 b1 c2 new3");
  });

  it("inserts at an index", () => {
    expect(ids(insertAt(list("a", "b"), q("x"), 1))).toBe("a0 x1 b2");
  });
});

describe("option IDs", () => {
  it("sends drafts without an ID, then with the ID the server gave them", () => {
    const draft = { ...newOption(), label: "New" };
    const options = [{ id: "o1", label: "Old", position: 0 }, draft];
    const realIds = new Map<string, string>();

    expect(toUpdate({ options, title: "T" }, realIds)).toEqual({
      title: "T",
      options: [
        { id: "o1", label: "Old" },
        { id: null, label: "New" },
      ],
    });

    rememberOptionIds(options, [options[0]!, { id: "o2", label: "New", position: 1 }], realIds);
    expect(toUpdate({ options }, realIds).options?.[1]).toEqual({ id: "o2", label: "New" });
  });

  it("never sends a blank choice label", () => {
    const options = [{ id: "o1", label: "  ", position: 0 }];
    expect(toUpdate({ options }, new Map()).options).toEqual([{ id: "o1", label: "Choice 1" }]);
  });

  it("leaves edits without options untouched", () => {
    expect(toUpdate({ required: true }, new Map())).toEqual({ required: true });
  });
});
