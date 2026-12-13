"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import { Sparkles } from "lucide-react";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { useLandingTheme } from "./landing-theme";

/** "How it's designed": seamless auto-playing, silent, control-free product walkthrough. */
export function VideoShowcase() {
  const { mode, palette } = useLandingTheme();
  const isLight = mode === "light";
  const videoRef = useRef<HTMLVideoElement>(null);
  const sectionRef = useRef<HTMLElement>(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "center center"],
  });

  const frameScale = useTransform(scrollYProgress, [0, 1], [0.95, 1]);
  const frameOpacity = useTransform(scrollYProgress, [0, 0.35], [0.7, 1]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = true;
    vid.defaultMuted = true;
    const playPromise = vid.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        // Ignore browser autoplay policy promise rejection; muted + playsInline will auto-start.
      });
    }
  }, []);

  return (
    <section
      ref={sectionRef}
      id="video-demo"
      className={cn(
        "relative overflow-hidden py-20 transition-colors duration-300 sm:py-28",
        isLight ? "bg-white text-[#191919]" : "bg-[#1D1423] text-white",
      )}
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-2xl"
        >
          <span
            style={{ color: palette.accent }}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-semibold",
              isLight ? "border-[#191919]/10 bg-[#FAF8F5]" : "border-white/15 bg-white/8",
            )}
          >
            <Sparkles className="size-3" /> Product in motion
          </span>
          <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
            How it&apos;s designed
          </h2>
          <p className={cn("mt-2 text-sm sm:text-base", isLight ? "text-[#191919]/65" : "text-white/65")}>
            Calm, one-question-at-a-time screens, fluid keyboard navigation, and instant visual
            feedback — built to feel effortless.
          </p>
        </motion.div>

        <motion.div
          style={{ scale: frameScale, opacity: frameOpacity }}
          className="relative mt-10"
        >
          {/* Ambient studio glow behind the video */}
          <div
            aria-hidden
            style={{ backgroundColor: palette.accent }}
            className="pointer-events-none absolute -inset-3 rounded-[2.75rem] opacity-15 blur-2xl"
          />

          <div
            className={cn(
              "relative overflow-hidden rounded-[2rem] border p-2 shadow-2xl sm:rounded-[2.25rem] sm:p-3",
              isLight
                ? "border-[#191919]/12 bg-[#FAF8F5]"
                : "border-white/15 bg-[#120C17]/90 backdrop-blur-2xl",
            )}
          >
            {/* Minimal studio browser dots for realistic product feel */}
            <div className="mb-2 flex items-center justify-between px-3 pt-1">
              <div className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-rose-400/70" />
                <span className="size-2.5 rounded-full bg-amber-400/70" />
                <span className="size-2.5 rounded-full bg-emerald-400/70" />
              </div>
              <span
                className={cn(
                  "rounded-full px-3 py-0.5 text-[10px] font-medium tracking-wide",
                  isLight ? "bg-black/5 text-[#191919]/50" : "bg-white/6 text-white/45",
                )}
              >
                formflow.app/builder
              </span>
              <span className="w-10" />
            </div>

            <div className="overflow-hidden rounded-[1.5rem] bg-[#12141A]">
              <video
                ref={videoRef}
                src="/videos/formflow-design.mp4"
                poster="/videos/formflow-design-poster.jpg"
                autoPlay
                loop
                muted
                playsInline
                preload="auto"
                disablePictureInPicture
                controlsList="nodownload nofullscreen noremoteplayback"
                aria-label="Formflow product walkthrough"
                className="pointer-events-none aspect-video w-full select-none object-cover"
              />
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
