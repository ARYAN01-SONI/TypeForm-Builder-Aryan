"use client";

import { motion, useScroll, useSpring } from "framer-motion";
import { useLandingTheme } from "./landing-theme";

export function WelcomeAndScrollChrome() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 160, damping: 24 });
  const { palette } = useLandingTheme();

  return (
    <motion.div
      aria-hidden
      style={{ scaleX, backgroundColor: palette.accent }}
      className="fixed inset-x-0 top-0 z-[70] h-[3px] origin-left shadow-[0_0_12px_currentColor]"
    />
  );
}
