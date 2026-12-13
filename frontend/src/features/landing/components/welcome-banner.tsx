"use client";

import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { LogoMark } from "@/components/common/logo";
import { useT } from "@/lib/i18n/i18n-store";
import { useLandingTheme } from "./landing-theme";

export function WelcomeAndScrollChrome() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 160, damping: 24 });
  const { palette, mode } = useLandingTheme();
  const { t } = useT();
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 1850);
    return () => clearTimeout(timer);
  }, []);

  const isDark = mode === "dark";

  return (
    <>
      {/* Top Scroll-Linked Progress Bar */}
      <motion.div
        aria-hidden
        style={{ scaleX, backgroundColor: palette.accent }}
        className="fixed inset-x-0 top-0 z-[70] h-[3px] origin-left shadow-[0_0_12px_currentColor]"
      />

      {/* Instant Full-Screen Cinematic Welcome Overlay */}
      <AnimatePresence>
        {showSplash && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.04, filter: "blur(14px)" }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className={
              isDark
                ? "fixed inset-0 z-[80] flex flex-col items-center justify-center bg-[#07070B]/95 px-6 text-center text-white backdrop-blur-2xl"
                : "fixed inset-0 z-[80] flex flex-col items-center justify-center bg-[#FAF8F5]/95 px-6 text-center text-[#191919] backdrop-blur-2xl"
            }
          >
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col items-center"
            >
              <div
                style={{ backgroundColor: palette.accent }}
                className="mb-6 grid size-16 place-items-center rounded-2xl text-white shadow-xl"
              >
                <LogoMark className="size-9" />
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-current/15 px-3.5 py-1 text-xs font-medium opacity-75">
                <Sparkles className="size-3.5" /> Formflow Studio
              </span>
              <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-5xl">
                {t.welcomeTitle}
              </h2>
              <p className="mt-3 max-w-md text-sm opacity-70 sm:text-base">{t.welcomeSub}</p>
              <button
                type="button"
                onClick={() => setShowSplash(false)}
                style={{ backgroundColor: palette.accent }}
                className="mt-7 inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs font-semibold text-white shadow-md transition hover:brightness-110"
              >
                {t.welcomeSkip} <ArrowRight className="size-3.5" />
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
