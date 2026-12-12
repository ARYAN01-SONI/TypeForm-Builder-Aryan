import { describe, expect, it } from "vitest";
import { mergeJson } from "./form-edit";

describe("mergeJson", () => {
  it("merges nested objects key by key, keeping the rest", () => {
    const form = {
      title: "Kept",
      theme: { font: "lora", button_color: "#000000" },
      settings: { thank_you_screen: { title: "Thanks", description: "Bye" } },
    };
    expect(
      mergeJson(form, {
        theme: { button_color: "#ffffff" },
        settings: { thank_you_screen: { description: null }, welcome_screen: { title: "Hi" } },
      }),
    ).toEqual({
      title: "Kept",
      theme: { font: "lora", button_color: "#ffffff" },
      settings: {
        thank_you_screen: { title: "Thanks", description: null },
        welcome_screen: { title: "Hi" },
      },
    });
  });

  it("combines queued edits, the later one winning", () => {
    const earlier = { theme: { font: "lora", answer_color: "#111111" } };
    expect(mergeJson(earlier, { theme: { font: null } })).toEqual({
      theme: { font: null, answer_color: "#111111" },
    });
  });

  it("replaces a cleared (null) screen with a new one", () => {
    expect(mergeJson({ welcome_screen: null }, { welcome_screen: { title: "Hi" } })).toEqual({
      welcome_screen: { title: "Hi" },
    });
  });

  it("does not change its inputs", () => {
    const base = { theme: { font: "lora" } };
    mergeJson(base, { theme: { font: "inter" } });
    expect(base).toEqual({ theme: { font: "lora" } });
  });
});
