/** A form's theme (`form.theme`) as CSS: the `--form-*` colour variables and the font. */
import { JetBrains_Mono, Lora, Montserrat, Nunito } from "next/font/google";
import type { CSSProperties } from "react";
import type { Theme } from "@/types/api";

// Not preloaded: a page downloads only the font its form uses. Inter is the app's own font.
const montserrat = Montserrat({ subsets: ["latin"], preload: false });
const lora = Lora({ subsets: ["latin"], preload: false });
const nunito = Nunito({ subsets: ["latin"], preload: false });
const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  preload: false,
  fallback: ["ui-monospace", "monospace"],
});

export type ThemeFont = NonNullable<Theme["font"]>;
export type ThemeColor = Exclude<keyof Theme, "font">;
export type FullTheme = { [K in keyof Theme]-?: NonNullable<Theme[K]> };

/** A form without a theme. The colours match the `--form-*` defaults in globals.css. */
export const DEFAULT_THEME: FullTheme = {
  background_color: "#ffffff",
  question_color: "#191919",
  answer_color: "#0445af",
  button_color: "#0445af",
  button_text_color: "#ffffff",
  font: "inter",
};

export const FONTS: Record<ThemeFont, { label: string; family?: string }> = {
  inter: { label: "Inter" },
  montserrat: { label: "Montserrat", family: montserrat.style.fontFamily },
  lora: { label: "Lora", family: lora.style.fontFamily },
  nunito: { label: "Nunito", family: nunito.style.fontFamily },
  jetbrains_mono: { label: "JetBrains Mono", family: jetbrainsMono.style.fontFamily },
};

const COLOR_VARS: Record<ThemeColor, string> = {
  background_color: "--form-bg",
  question_color: "--form-question",
  answer_color: "--form-answer",
  button_color: "--form-button",
  button_text_color: "--form-button-text",
};

/** Inline style for a form's root. Unset keys keep the defaults from globals.css. */
export function themeStyle(theme: Theme): CSSProperties {
  const style: Record<string, string> = {};
  for (const [key, cssVar] of Object.entries(COLOR_VARS)) {
    const color = theme[key as ThemeColor];
    if (color) style[cssVar] = color;
  }
  const family = theme.font && FONTS[theme.font].family;
  if (family) style.fontFamily = family;
  return style;
}

/** Every key filled in: the theme's value, else the default. */
export const fullTheme = (theme: Theme): FullTheme => ({
  ...DEFAULT_THEME,
  ...Object.fromEntries(Object.entries(theme).filter(([, value]) => value != null)),
});
