import { describe, expect, it } from "vitest";
import type { AnswerOut, ResultColumn } from "@/types/api";
import { formatAnswer, formatDuration } from "./format";

describe("formatDuration", () => {
  it("shows mm:ss under an hour and h:mm:ss from an hour", () => {
    expect(formatDuration(0)).toBe("00:00");
    expect(formatDuration(257.4)).toBe("04:17");
    expect(formatDuration(3723)).toBe("1:02:03");
  });
});

describe("formatAnswer", () => {
  const column: ResultColumn = {
    question_id: "q",
    type: "multiple_choice",
    title: "Pick",
    deleted: false,
    properties: {},
  };
  const answer = (value: AnswerOut["value"], selected: AnswerOut["selected_options"] = null) => ({
    question_id: "q",
    type: column.type,
    value,
    selected_options: selected,
  });

  it("labels choices from the answer and marks deleted options", () => {
    const picked = [
      { id: "a", label: "A", deleted: false },
      { id: "b", label: "B", deleted: true },
    ];
    expect(formatAnswer(column, answer(["a", "b"], picked))).toBe("A, B (deleted)");
  });

  it("is empty when there is no answer", () => {
    expect(formatAnswer(column, undefined)).toBe("");
    expect(formatAnswer(column, answer(null))).toBe("");
  });
});
