"use client";

import { motion, useMotionTemplate, useMotionValue, useSpring } from "framer-motion";
import { useEffect } from "react";

/**
 * Subtle, Apple/Linear-style ambient radial spotlight that follows the cursor
 * smoothly without any distracting floating rings or dots.
 */
export function CursorGlow({
  color = "rgba(4, 69, 175, 0.10)",
  size = 520,
}: {
  color?: string;
  size?: number;
  showRing?: boolean;
}) {
  const mouseX = useMotionValue(-1000);
  const mouseY = useMotionValue(-1000);
  const smoothX = useSpring(mouseX, { stiffness: 180, damping: 30, mass: 0.4 });
  const smoothY = useSpring(mouseY, { stiffness: 180, damping: 30, mass: 0.4 });

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [mouseX, mouseY]);

  const background = useMotionTemplate`radial-gradient(${size}px circle at ${smoothX}px ${smoothY}px, ${color}, transparent 72%)`;

  return (
    <motion.div
      aria-hidden
      style={{ background }}
      className="pointer-events-none fixed inset-0 z-0 transition-opacity duration-500"
    />
  );
}

/**
 * Moving low-opacity Apple-style ambient blobs behind frosted-glass forms.
 */
export function GlassAmbientOrbs() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <motion.div
        animate={{
          x: [0, 45, -25, 0],
          y: [0, -35, 30, 0],
          scale: [1, 1.08, 0.96, 1],
        }}
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -top-24 -left-24 size-[420px] rounded-full bg-answer/15 blur-3xl"
      />
      <motion.div
        animate={{
          x: [0, -40, 30, 0],
          y: [0, 35, -30, 0],
          scale: [1, 0.94, 1.08, 1],
        }}
        transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -right-24 -bottom-24 size-[440px] rounded-full bg-button/12 blur-3xl"
      />
    </div>
  );
}
