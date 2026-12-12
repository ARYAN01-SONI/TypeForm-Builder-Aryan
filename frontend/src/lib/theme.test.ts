import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { DEFAULT_THEME, fullTheme, themeStyle } from "./theme";

// next/font only works inside the Next.js compiler; each loader returns its font's family here.
vi.mock("next/font/google", () => {
  const font = (name: string) => () => ({ style: { fontFamily: `'${name}'` } });
  return {
    Montserrat: font("Montserrat"),
    Lora: font("Lora"),
    Nunito: font("Nunito"),
    JetBrains_Mono: font("JetBrains Mono"),
  };
});

describe("themeStyle", () => {
  it("maps set colours to the --form-* variables and the font to font-family", () => {
    expect(
      themeStyle({ background_color: "#191919", button_text_color: "#ffffff", font: "lora" }),
    ).toEqual({ "--form-bg": "#191919", "--form-button-text": "#ffffff", fontFamily: "'Lora'" });
  });

  it("leaves unset and cleared keys, and Inter (the app font), to the defaults", () => {
    expect(themeStyle({})).toEqual({});
    expect(themeStyle({ question_color: null, font: "inter" })).toEqual({});
  });
});

describe("fullTheme", () => {
  it("fills in the defaults", () => {
    expect(fullTheme({ answer_color: "#123456", font: null })).toEqual({
      ...DEFAULT_THEME,
      answer_color: "#123456",
    });
  });

  it("uses the same defaults as globals.css", () => {
    const css = readFileSync(new URL("../styles/globals.css", import.meta.url), "utf8");
    expect(css).toContain(`--form-bg: ${DEFAULT_THEME.background_color};`);
    expect(css).toContain(`--form-question: ${DEFAULT_THEME.question_color};`);
    expect(css).toContain(`--form-answer: ${DEFAULT_THEME.answer_color};`);
    expect(css).toContain(`--form-button: ${DEFAULT_THEME.button_color};`);
    expect(css).toContain(`--form-button-text: ${DEFAULT_THEME.button_text_color};`);
  });
});
