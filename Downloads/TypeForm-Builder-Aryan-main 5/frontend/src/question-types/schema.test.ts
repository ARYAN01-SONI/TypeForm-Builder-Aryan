import { describe, expect, it } from "vitest";
import type { ZodType } from "zod";
import { schema as dropdown } from "./dropdown/schema";
import { schema as email } from "./email/schema";
import { schema as multipleChoice } from "./multiple-choice/schema";
import { schema as number } from "./number/schema";
import { schema as rating } from "./rating/schema";
import { schema as shortText } from "./short-text/schema";
import { schema as yesNo } from "./yes-no/schema";
import type { Question } from "./types";

const question = <P>(properties: P, required = true): Question<P> => ({
  id: "q",
  type: "short_text",
  title: "Q",
  description: null,
  required,
  position: 0,
  properties,
  options: [
    { id: "a", label: "A", position: 0 },
    { id: "b", label: "B", position: 1 },
  ],
});

/** The first error message, or null when valid. Messages mirror the backend handlers. */
const check = (s: ZodType, value: unknown) => {
  const result = s.safeParse(value);
  return result.success ? null : result.error.issues[0]?.message;
};

describe("required handling", () => {
  it.each([undefined, "", "   ", []])("treats %j as empty", (value) => {
    expect(check(shortText(question({ max_length: null })), value)).toBe("Please fill this in.");
    expect(check(shortText(question({ max_length: null }, false)), value)).toBeNull();
  });

  it("asks for a selection on choice types", () => {
    for (const s of [
      multipleChoice(question({ allow_multiple: true })),
      dropdown(question({ alphabetical_order: false })),
      yesNo(question({})),
      rating(question({ steps: 5, shape: "star" as const })),
    ]) {
      expect(check(s, undefined)).toBe("Please make a selection.");
    }
  });
});

describe("text", () => {
  it("enforces max length after trimming", () => {
    const s = shortText(question({ max_length: 3 }));
    expect(check(s, " abc ")).toBeNull();
    expect(check(s, "abcd")).toBe("Please use at most 3 characters.");
  });

  it("validates email format", () => {
    const s = email(question({}));
    expect(check(s, "jane@example.com")).toBeNull();
    for (const bad of ["jane", "jane@", "jane@example", "a b@c.de"]) {
      expect(check(s, bad)).toBe("Hmm, that email doesn't look right.");
    }
  });
});

describe("numbers", () => {
  it("checks range and rejects NaN", () => {
    const s = number(question({ min: 0, max: 10 }));
    expect(check(s, 7)).toBeNull();
    expect(check(s, -1)).toBe("Please enter a number of at least 0.");
    expect(check(s, 11)).toBe("Please enter a number no greater than 10.");
    expect(check(s, Number("-"))).toBe("Please enter a number.");
  });

  it("accepts whole ratings within the scale", () => {
    const s = rating(question({ steps: 5, shape: "star" }));
    expect(check(s, 5)).toBeNull();
    for (const bad of [0, 6, 2.5])
      expect(check(s, bad)).toBe("Please choose a rating from 1 to 5.");
  });

  it("requires a boolean for yes/no", () => {
    expect(check(yesNo(question({})), false)).toBeNull();
  });
});

describe("choices", () => {
  it("accepts only the question's options", () => {
    const s = dropdown(question({ alphabetical_order: false }));
    expect(check(s, ["a"])).toBeNull();
    expect(check(s, ["zzz"])).toBe("Please choose one of the listed options.");
    expect(check(s, ["a", "b"])).toBe("Please choose only one option.");
  });

  it("allows several when allow_multiple is on", () => {
    expect(check(multipleChoice(question({ allow_multiple: true })), ["a", "b"])).toBeNull();
  });
});
