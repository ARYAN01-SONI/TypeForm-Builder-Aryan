"use client";

import { motion } from "framer-motion";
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
        "relative min-h-dvh overflow-x-hidden transition-colors duration-300",
        isLight
          ? "bg-[#FAF8F5] text-[#191919] selection:bg-violet-500/20"
          : "bg-[#0B0617] text-white selection:bg-violet-500/30",
      )}
    >
      {/* Soft drifting purple cloud aura like Typeform */}
      <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <motion.div
          animate={{
            x: [0, 70, -40, 0],
            y: [0, -45, 35, 0],
            scale: [1, 1.12, 0.96, 1],
          }}
          transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
          className={cn(
            "absolute -top-36 -left-24 size-[540px] rounded-full bg-[#8B5CF6] blur-[130px]",
            isLight ? "opacity-[0.13]" : "opacity-[0.22]",
          )}
        />
        <motion.div
          animate={{
            x: [0, -65, 45, 0],
            y: [0, 55, -35, 0],
            scale: [1, 0.94, 1.1, 1],
          }}
          transition={{ duration: 25, repeat: Infinity, ease: "easeInOut" }}
          className={cn(
            "absolute top-1/3 -right-32 size-[500px] rounded-full bg-[#C084FC] blur-[140px]",
            isLight ? "opacity-[0.12]" : "opacity-[0.18]",
          )}
        />
        <motion.div
          animate={{
            x: [0, 50, -50, 0],
            y: [0, -30, 40, 0],
            scale: [1, 1.08, 0.95, 1],
          }}
          transition={{ duration: 28, repeat: Infinity, ease: "easeInOut" }}
          className={cn(
            "absolute -bottom-36 left-1/3 size-[480px] rounded-full bg-[#7C3AED] blur-[140px]",
            isLight ? "opacity-[0.10]" : "opacity-[0.20]",
          )}
        />
      </div>

      <CursorGlow color={palette.glow} />
      {children}
    </div>
  );
}
