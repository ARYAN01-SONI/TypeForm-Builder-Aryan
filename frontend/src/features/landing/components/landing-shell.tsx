"use client";

import type { ReactNode } from "react";
import { CursorGlow } from "@/components/common/cursor-glow";
import { useT } from "@/lib/i18n/i18n-store";
import { cn } from "@/lib/utils";
import { useLandingTheme } from "./landing-theme";

export function LandingShell({ children }: { children: ReactNode }) {
  const { mode, palette } = useLandingTheme();
  const { meta } = useT();
  const isLight = mode === "light";

  return (
    <div
      dir={meta.dir}
      className={cn(
        "relative min-h-dvh transition-colors duration-300",
        isLight
          ? "bg-gradient-to-b from-[#F5F0FF] via-[#FAF7FF] to-[#FAF8F5] text-[#191919] selection:bg-violet-500/20"
          : "bg-[#17101B] text-white selection:bg-violet-500/30",
      )}
    >
      <CursorGlow color={palette.glow} />
      {children}
    </div>
  );
}
