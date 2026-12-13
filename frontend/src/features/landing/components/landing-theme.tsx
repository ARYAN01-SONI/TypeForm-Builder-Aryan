"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

export interface LandingPalette {
  id: string;
  name: string;
  accent: string;
  secondary: string;
  glow: string;
  pillBg: string;
}

export const LANDING_PALETTES: LandingPalette[] = [
  {
    id: "aurora",
    name: "Royal Purple",
    accent: "#7C3AED",
    secondary: "#A855F7",
    glow: "rgba(124, 58, 237, 0.22)",
    pillBg: "from-[#6D28D9] to-[#A855F7]",
  },
  {
    id: "typeform",
    name: "Typeform Cobalt",
    accent: "#0445AF",
    secondary: "#2563EB",
    glow: "rgba(4, 69, 175, 0.16)",
    pillBg: "from-[#0445AF] to-[#3B82F6]",
  },
  {
    id: "emerald",
    name: "Emerald Matrix",
    accent: "#059669",
    secondary: "#10B981",
    glow: "rgba(16, 185, 129, 0.18)",
    pillBg: "from-emerald-600 to-teal-400",
  },
  {
    id: "crimson",
    name: "Neon Sunset",
    accent: "#E11D48",
    secondary: "#F59E0B",
    glow: "rgba(244, 63, 94, 0.18)",
    pillBg: "from-rose-600 to-amber-500",
  },
];

const ThemeCtx = createContext<{
  mode: "light" | "dark";
  toggleMode: () => void;
  palette: LandingPalette;
  setPalette: (p: LandingPalette) => void;
}>({
  mode: "light",
  toggleMode: () => {},
  palette: LANDING_PALETTES[0]!,
  setPalette: () => {},
});

export function LandingThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<"light" | "dark">("light");
  const [palette, setPalette] = useState<LandingPalette>(LANDING_PALETTES[0]!);
  const toggleMode = () => setMode((m) => (m === "light" ? "dark" : "light"));

  return (
    <ThemeCtx.Provider value={{ mode, toggleMode, palette, setPalette }}>
      {children}
    </ThemeCtx.Provider>
  );
}

export function useLandingTheme() {
  return useContext(ThemeCtx);
}
