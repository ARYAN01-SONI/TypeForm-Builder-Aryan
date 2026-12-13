import { DEFAULT_THEME, type FullTheme } from "@/lib/theme";

/** The Design panel's theme gallery: Typeform-like palettes, each with its font. */
export const PRESETS: { name: string; theme: FullTheme }[] = [
  { name: "Classic", theme: DEFAULT_THEME },
  {
    name: "Midnight",
    theme: {
      background_color: "#1c1c1e",
      question_color: "#ffffff",
      answer_color: "#b9d3ff",
      button_color: "#b9d3ff",
      button_text_color: "#1c1c1e",
      font: "inter",
    },
  },
  {
    name: "Lagoon",
    theme: {
      background_color: "#e4f3f1",
      question_color: "#0b3d3a",
      answer_color: "#0f6b64",
      button_color: "#0f6b64",
      button_text_color: "#ffffff",
      font: "nunito",
    },
  },
  {
    name: "Blush",
    theme: {
      background_color: "#fdf0ee",
      question_color: "#4a1d1f",
      answer_color: "#b4233a",
      button_color: "#b4233a",
      button_text_color: "#ffffff",
      font: "lora",
    },
  },
  {
    name: "Lavender",
    theme: {
      background_color: "#efeaff",
      question_color: "#2d1b69",
      answer_color: "#5b3cc4",
      button_color: "#5b3cc4",
      button_text_color: "#ffffff",
      font: "montserrat",
    },
  },
  {
    name: "Sunflower",
    theme: {
      background_color: "#fff6d6",
      question_color: "#2b2100",
      answer_color: "#7a4f00",
      button_color: "#2b2100",
      button_text_color: "#fff6d6",
      font: "montserrat",
    },
  },
  {
    name: "Forest",
    theme: {
      background_color: "#1f3b2d",
      question_color: "#f3efe2",
      answer_color: "#e9c46a",
      button_color: "#e9c46a",
      button_text_color: "#1f3b2d",
      font: "lora",
    },
  },
  {
    name: "Terminal",
    theme: {
      background_color: "#0d1117",
      question_color: "#e6edf3",
      answer_color: "#3fb950",
      button_color: "#3fb950",
      button_text_color: "#0d1117",
      font: "jetbrains_mono",
    },
  },
];
