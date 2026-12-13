import { describe, expect, it } from "vitest";
import { DEFAULT_THEME } from "@/lib/theme";
import { AA_CONTRAST, contrastRatio, lowContrast } from "./contrast";
import { PRESETS } from "./presets";

describe("contrastRatio", () => {
  it("matches the WCAG reference values", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21);
    expect(contrastRatio("#ffffff", "#ffffff")).toBe(1);
    expect(contrastRatio("#777777", "#ffffff")).toBeCloseTo(4.48, 2);
    expect(contrastRatio("#ffffff", "#0445af")).toBe(contrastRatio("#0445af", "#ffffff"));
  });
});

describe("lowContrast", () => {
  it("names each text colour below AA on its background", () => {
    const theme = { ...DEFAULT_THEME, answer_color: "#dddddd", button_text_color: "#0445af" };
    expect(lowContrast(theme).map((w) => w.label)).toEqual(["Answers", "Button text"]);
    expect(lowContrast(theme)[0]?.ratio).toBeLessThan(AA_CONTRAST);
  });

  it.each(PRESETS)("passes for the $name preset", ({ theme }) => {
    expect(lowContrast(theme)).toEqual([]);
  });
});
