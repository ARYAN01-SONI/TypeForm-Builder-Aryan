"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type AppThemeId = "dark-purple" | "light" | "midnight-blue" | "emerald-dark";

export interface AppThemeOption {
  id: AppThemeId;
  label: string;
  swatch: string;
  isDark: boolean;
  pageBg: string;
  surfaceBg: string;
  textClass: string;
  borderClass: string;
}

export const APP_THEMES: AppThemeOption[] = [
  {
    id: "dark-purple",
    label: "Dark Purple",
    swatch: "#7C3AED",
    isDark: true,
    pageBg: "bg-[#0B0617] text-white",
    surfaceBg: "bg-[#140C28] text-white border-[#2E1B5B]",
    textClass: "text-white",
    borderClass: "border-[#2E1B5B]",
  },
  {
    id: "light",
    label: "Clean Light",
    swatch: "#FAF8F5",
    isDark: false,
    pageBg: "bg-[#FAFAFA] text-[#191919]",
    surfaceBg: "bg-white text-[#191919] border-[#E5E5E5]",
    textClass: "text-[#191919]",
    borderClass: "border-[#E5E5E5]",
  },
  {
    id: "midnight-blue",
    label: "Midnight Blue",
    swatch: "#2563EB",
    isDark: true,
    pageBg: "bg-[#070B19] text-white",
    surfaceBg: "bg-[#0F172A] text-white border-[#1E293B]",
    textClass: "text-white",
    borderClass: "border-[#1E293B]",
  },
  {
    id: "emerald-dark",
    label: "Emerald Dark",
    swatch: "#059669",
    isDark: true,
    pageBg: "bg-[#051410] text-white",
    surfaceBg: "bg-[#0A221B] text-white border-[#144033]",
    textClass: "text-white",
    borderClass: "border-[#144033]",
  },
];

interface AppThemeState {
  themeId: AppThemeId;
  setThemeId: (id: AppThemeId) => void;
}

export const useAppThemeStore = create<AppThemeState>()(
  persist(
    (set) => ({
      themeId: "dark-purple",
      setThemeId: (themeId) => set({ themeId }),
    }),
    { name: "formflow-app-theme" },
  ),
);

export function useAppTheme() {
  const themeId = useAppThemeStore((s) => s.themeId);
  const setThemeId = useAppThemeStore((s) => s.setThemeId);
  const theme = APP_THEMES.find((t) => t.id === themeId) ?? APP_THEMES[0]!;
  return { theme, themeId, setThemeId };
}
