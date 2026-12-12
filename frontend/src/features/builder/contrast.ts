import type { FullTheme } from "@/lib/theme";

/** WCAG AA for normal-size text. */
export const AA_CONTRAST = 4.5;

const channel = (value: number) => {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

/** WCAG relative luminance of a `#rrggbb` colour. */
const luminance = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * channel(n >> 16) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
};

/** WCAG contrast ratio of two `#rrggbb` colours, from 1 to 21. */
export function contrastRatio(a: string, b: string) {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

const PAIRS = [
  { text: "question_color", background: "background_color", label: "Questions" },
  { text: "answer_color", background: "background_color", label: "Answers" },
  { text: "button_text_color", background: "button_color", label: "Button text" },
] as const;

/** The theme's text colours that fall below WCAG AA on their background. */
export const lowContrast = (theme: FullTheme) =>
  PAIRS.map(({ text, background, label }) => ({
    label,
    ratio: contrastRatio(theme[text], theme[background]),
  })).filter(({ ratio }) => ratio < AA_CONTRAST);
