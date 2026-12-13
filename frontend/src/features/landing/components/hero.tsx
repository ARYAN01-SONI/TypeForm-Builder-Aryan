"use client";

import {
  AnimatePresence,
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  CornerDownLeft,
  Mic,
  MicOff,
  RotateCcw,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useT } from "@/lib/i18n/i18n-store";
import { cn } from "@/lib/utils";
import { speakText, stopSpeaking, useSpeechInput } from "@/lib/voice/use-voice";
import { useLandingTheme } from "./landing-theme";

const GOALS = [
  { key: "A", label: "Customer feedback & NPS" },
  { key: "B", label: "Product waitlist & lead capture" },
  { key: "C", label: "User research & onboarding" },
];

export function HeroSection() {
  const { palette, mode } = useLandingTheme();
  const { t, meta } = useT();
  const isDark = mode === "dark";

  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [goal, setGoal] = useState<string | null>(null);
  const [rating, setRating] = useState<number>(0);
  const [voiceOn, setVoiceOn] = useState(false);

  const ptrX = useMotionValue(0);
  const ptrY = useMotionValue(0);
  const orbX = useSpring(useTransform(ptrX, [-0.5, 0.5], [-28, 28]), {
    stiffness: 120,
    damping: 24,
  });
  const orbY = useSpring(useTransform(ptrY, [-0.5, 0.5], [-24, 24]), {
    stiffness: 120,
    damping: 24,
  });
  const cardRotateX = useSpring(useTransform(ptrY, [-0.5, 0.5], [4, -4]), {
    stiffness: 150,
    damping: 25,
  });
  const cardRotateY = useSpring(useTransform(ptrX, [-0.5, 0.5], [-5, 5]), {
    stiffness: 150,
    damping: 25,
  });

  const { scrollY } = useScroll();
  const heroScrollY = useTransform(scrollY, [0, 500], [0, 55]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      ptrX.set(e.clientX / window.innerWidth - 0.5);
      ptrY.set(e.clientY / window.innerHeight - 0.5);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [ptrX, ptrY]);

  const { listening, toggle: toggleMic } = useSpeechInput((text) => setName(text));

  useEffect(() => {
    if (!voiceOn) {
      stopSpeaking();
      return;
    }
    const prompts = [
      "Hey there! What's your first name?",
      `Nice to meet you${name.trim() ? `, ${name.trim()}` : ""}! What are you building?`,
      "How smooth does this feel so far?",
      `Thanks${name.trim() ? `, ${name.trim()}` : ""}! Your form is ready.`,
    ];
    speakText(prompts[step] ?? "");
    return () => stopSpeaking();
  }, [voiceOn, step, name]);

  const progress = step === 3 ? 100 : Math.round(((step + 1) / 3) * 100);

  const resetDemo = () => {
    setStep(0);
    setName("");
    setGoal(null);
    setRating(0);
  };

  return (
    <section
      dir={meta.dir}
      className={cn(
        "relative overflow-hidden pt-14 pb-24 transition-colors duration-300 sm:pt-20 sm:pb-32",
        isDark ? "bg-transparent text-white" : "bg-transparent text-[#191919]",
      )}
    >
      {/* Cursor-reactive organic rounded aurora blobs */}
      <motion.div
        aria-hidden
        style={{ x: orbX, y: orbY, backgroundColor: palette.accent }}
        className={cn(
          "pointer-events-none absolute -top-32 left-1/5 size-[480px] rounded-[42%_58%_62%_38%/45%_55%_45%_55%] blur-[110px]",
          isDark ? "opacity-20" : "opacity-12",
        )}
      />
      <motion.div
        aria-hidden
        style={{
          x: useTransform(orbX, (v) => -v * 1.2),
          y: useTransform(orbY, (v) => -v * 1.2),
          backgroundColor: palette.secondary,
        }}
        className={cn(
          "pointer-events-none absolute top-24 right-1/6 size-[420px] rounded-[58%_42%_38%_62%/55%_45%_55%_45%] blur-[110px]",
          isDark ? "opacity-18" : "opacity-14",
        )}
      />

      <motion.div
        style={{ y: heroScrollY }}
        className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[1.05fr_1fr]"
      >
        {/* Left Copy */}
        <motion.div
          initial={{ opacity: 0, y: 24, filter: "blur(8px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          <span
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-medium backdrop-blur-xl",
              isDark
                ? "border-white/15 bg-white/8 text-white/90"
                : "border-black/10 bg-white/85 text-[#191919] shadow-2xs",
            )}
          >
            <Sparkles className="size-3.5" style={{ color: palette.accent }} />
            {t.heroBadge}
          </span>

          <h1 className="mt-6 text-4xl leading-[1.06] font-semibold tracking-tight sm:text-5xl lg:text-[56px]">
            {t.heroTitleStart}
            <span className={cn("bg-gradient-to-r bg-clip-text text-transparent", palette.pillBg)}>
              {t.heroTitleAccent}
            </span>
            {t.heroTitleEnd}
          </h1>

          <p
            className={cn(
              "mt-6 max-w-xl text-base leading-relaxed sm:text-lg",
              isDark ? "text-white/70" : "text-[#525255]",
            )}
          >
            {t.heroDesc}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <Link
              href="/workspace"
              style={{ backgroundColor: palette.accent }}
              className="inline-flex h-12 items-center gap-2 rounded-full px-7 text-sm font-semibold text-white shadow-lg transition hover:-translate-y-0.5 hover:brightness-110"
            >
              {t.ctaPrimary} <ArrowRight className="size-4" />
            </Link>
            <a
              href="#video-demo"
              className={cn(
                "inline-flex h-12 items-center gap-2 rounded-full border px-6 text-sm font-medium backdrop-blur-xl transition",
                isDark
                  ? "border-white/15 bg-white/8 text-white hover:bg-white/14"
                  : "border-black/12 bg-white/85 text-[#191919] hover:bg-white",
              )}
            >
              {t.ctaVideo}
            </a>
          </div>

          <div
            className={cn(
              "mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium",
              isDark ? "text-white/60" : "text-[#5E5E60]",
            )}
          >
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="size-4 text-emerald-500" /> 7+ Global Languages
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="size-4 text-emerald-500" /> Voice &amp; QR Share
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="size-4 text-emerald-500" /> 10+ Question Types
            </span>
          </div>
        </motion.div>

        {/* Right Interactive Live Mini-Typeform (3D Cursor-Tilt Frosted Glass Card) */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          style={{
            rotateX: cardRotateX,
            rotateY: cardRotateY,
            transformPerspective: 1000,
          }}
          className="relative"
        >
          <div
            className={cn(
              "overflow-hidden rounded-[2.25rem] border backdrop-blur-2xl",
              isDark
                ? "border-white/18 bg-[#12121A]/80 shadow-[0_32px_80px_-15px_rgba(0,0,0,0.75)]"
                : "border-white/80 bg-white/80 shadow-[0_28px_70px_-15px_rgba(25,25,25,0.16)]",
            )}
          >
            {/* Window Chrome */}
            <div
              className={cn(
                "flex items-center justify-between border-b px-5 py-3.5",
                isDark ? "border-white/10 bg-white/5" : "border-black/8 bg-[#F4F4F3]/70",
              )}
            >
              <div className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-[#FF5F56]" />
                <span className="size-2.5 rounded-full bg-[#FFBD2E]" />
                <span className="size-2.5 rounded-full bg-[#27C93F]" />
              </div>
              <span
                className={cn(
                  "rounded-full border px-3.5 py-1 text-[11px] font-medium",
                  isDark
                    ? "border-white/10 bg-white/8 text-white/80"
                    : "border-black/8 bg-white text-[#5E5E60]",
                )}
              >
                Live Glass Demo · Voice &amp; Keyboard
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setVoiceOn((v) => !v)}
                  title={voiceOn ? "Mute voice read-aloud" : "Read questions aloud"}
                  style={
                    voiceOn
                      ? { backgroundColor: `${palette.accent}22`, color: palette.accent }
                      : undefined
                  }
                  className={cn(
                    "rounded-full p-1.5 transition",
                    isDark
                      ? "text-white/60 hover:bg-white/10 hover:text-white"
                      : "text-[#5E5E60] hover:bg-black/5 hover:text-[#191919]",
                  )}
                >
                  {voiceOn ? <Volume2 className="size-3.5" /> : <VolumeX className="size-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={resetDemo}
                  title="Restart demo"
                  className={cn(
                    "rounded-full p-1.5 transition",
                    isDark
                      ? "text-white/60 hover:bg-white/10 hover:text-white"
                      : "text-[#5E5E60] hover:bg-black/5 hover:text-[#191919]",
                  )}
                >
                  <RotateCcw className="size-3.5" />
                </button>
              </div>
            </div>

            {/* Progress Bar */}
            <div className={cn("h-1 w-full", isDark ? "bg-white/10" : "bg-black/6")}>
              <motion.div
                className="h-full"
                style={{ backgroundColor: palette.accent }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.35, ease: "easeOut" }}
              />
            </div>

            {/* Question Stage */}
            <div className="relative min-h-[340px] p-7 sm:p-9">
              <AnimatePresence mode="wait">
                {step === 0 && (
                  <motion.div
                    key="step-0"
                    initial={{ opacity: 0, y: 24, filter: "blur(6px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: -24, filter: "blur(6px)" }}
                    transition={{ duration: 0.3 }}
                    className="space-y-5"
                  >
                    <div
                      className="flex items-center gap-2 text-xs font-semibold"
                      style={{ color: palette.accent }}
                    >
                      <span>1</span>
                      <ArrowRight className="size-3" />
                      <span className="tracking-wider uppercase">Quick intro</span>
                    </div>
                    <h2 className="text-2xl font-medium">
                      Hey there! What&apos;s your first name?
                    </h2>
                    <div className="relative flex items-center">
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && setStep(1)}
                        placeholder="Type or click mic to speak..."
                        style={{ color: isDark ? "#fff" : palette.accent }}
                        className={cn(
                          "w-full border-b-2 bg-transparent pr-11 pb-2 text-xl transition outline-none",
                          isDark
                            ? "border-white/25 placeholder:text-white/35 focus:border-white"
                            : "border-black/15 placeholder:text-black/30 focus:border-[#0445AF]",
                        )}
                      />
                      <button
                        type="button"
                        onClick={toggleMic}
                        title={listening ? "Stop listening" : "Speak your name"}
                        style={listening ? { backgroundColor: palette.accent } : undefined}
                        className={cn(
                          "absolute right-0 bottom-2 grid size-9 place-items-center rounded-full transition",
                          listening
                            ? "animate-pulse text-white ring-4 ring-black/15"
                            : isDark
                              ? "text-white/70 hover:bg-white/10"
                              : "text-[#0445AF]/70 hover:bg-[#0445AF]/10",
                        )}
                      >
                        {listening ? <MicOff className="size-4" /> : <Mic className="size-4" />}
                      </button>
                    </div>
                    <div className="flex items-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        style={{ backgroundColor: palette.accent }}
                        className="inline-flex items-center gap-1.5 rounded-full px-6 py-2.5 text-sm font-semibold text-white transition hover:brightness-110"
                      >
                        {t.ok} <Check className="size-4" />
                      </button>
                      <span className={cn("text-xs", isDark ? "text-white/50" : "text-[#7A7A7E]")}>
                        {t.pressEnter} <CornerDownLeft className="inline size-3" />
                      </span>
                    </div>
                  </motion.div>
                )}

                {step === 1 && (
                  <motion.div
                    key="step-1"
                    initial={{ opacity: 0, y: 24, filter: "blur(6px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: -24, filter: "blur(6px)" }}
                    transition={{ duration: 0.3 }}
                    className="space-y-4"
                  >
                    <div
                      className="flex items-center gap-2 text-xs font-semibold"
                      style={{ color: palette.accent }}
                    >
                      <span>2</span>
                      <ArrowRight className="size-3" />
                      <span className="tracking-wider uppercase">Use case</span>
                    </div>
                    <h2 className="text-2xl font-medium">
                      Nice to meet you{name.trim() ? `, ${name.trim()}` : ""}! What are you
                      building?
                    </h2>
                    <div className="space-y-2.5 pt-1">
                      {GOALS.map((g) => (
                        <button
                          key={g.key}
                          type="button"
                          onClick={() => {
                            setGoal(g.label);
                            setTimeout(() => setStep(2), 220);
                          }}
                          className={cn(
                            "flex w-full items-center gap-3 rounded-full border px-4 py-2.5 text-left text-sm font-medium transition",
                            goal === g.label
                              ? isDark
                                ? "border-white/50 bg-white/18 text-white"
                                : "border-[#0445AF] bg-[#0445AF]/8 text-[#0445AF]"
                              : isDark
                                ? "border-white/12 bg-white/6 text-white/85 hover:border-white/30"
                                : "border-black/10 bg-white text-[#191919] hover:border-black/30",
                          )}
                        >
                          <span
                            style={{ backgroundColor: palette.accent }}
                            className="grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold text-white"
                          >
                            {g.key}
                          </span>
                          {g.label}
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}

                {step === 2 && (
                  <motion.div
                    key="step-2"
                    initial={{ opacity: 0, y: 24, filter: "blur(6px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: -24, filter: "blur(6px)" }}
                    transition={{ duration: 0.3 }}
                    className="space-y-5"
                  >
                    <div
                      className="flex items-center gap-2 text-xs font-semibold"
                      style={{ color: palette.accent }}
                    >
                      <span>3</span>
                      <ArrowRight className="size-3" />
                      <span className="tracking-wider uppercase">Rating</span>
                    </div>
                    <h2 className="text-2xl font-medium">How smooth does this feel so far?</h2>
                    <div className="flex items-center gap-2.5 pt-1">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setRating(n)}
                          style={
                            rating >= n
                              ? {
                                  backgroundColor: `${palette.accent}22`,
                                  borderColor: palette.accent,
                                  color: palette.accent,
                                }
                              : undefined
                          }
                          className={cn(
                            "grid size-12 place-items-center rounded-full border transition hover:scale-105",
                            rating < n &&
                              (isDark
                                ? "border-white/15 bg-white/5 text-white/40"
                                : "border-black/12 bg-white text-[#9A9A9D]"),
                          )}
                        >
                          <Star className={cn("size-5", rating >= n && "fill-current")} />
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setStep(3)}
                      style={{ backgroundColor: palette.accent }}
                      className="inline-flex items-center gap-1.5 rounded-full px-7 py-2.5 text-sm font-semibold text-white transition hover:brightness-110"
                    >
                      {t.submit} <Check className="size-4" />
                    </button>
                  </motion.div>
                )}

                {step === 3 && (
                  <motion.div
                    key="step-3"
                    initial={{ opacity: 0, scale: 0.94, filter: "blur(6px)" }}
                    animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                    transition={{ duration: 0.35 }}
                    className="flex min-h-[260px] flex-col items-center justify-center text-center"
                  >
                    <div className="grid size-16 place-items-center rounded-full bg-emerald-500/20 text-emerald-500">
                      <CheckCircle2 className="size-8" />
                    </div>
                    <h3 className="mt-4 text-2xl font-semibold">
                      Thanks{name.trim() ? `, ${name.trim()}` : ""}!
                    </h3>
                    <p
                      className={cn(
                        "mt-1.5 max-w-xs text-sm",
                        isDark ? "text-white/65" : "text-[#5E5E60]",
                      )}
                    >
                      That took 8 seconds. Now imagine your own brand, logic jumps, and Slack alerts
                      wired up here.
                    </p>
                    <div className="mt-5 flex items-center gap-3">
                      <Link
                        href="/workspace"
                        style={{ backgroundColor: palette.accent }}
                        className="inline-flex items-center gap-1.5 rounded-full px-6 py-2.5 text-xs font-semibold text-white hover:brightness-110"
                      >
                        Build your own <ArrowRight className="size-3.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={resetDemo}
                        className={cn(
                          "rounded-full border px-4 py-2.5 text-xs font-medium",
                          isDark
                            ? "border-white/15 bg-white/8 text-white hover:bg-white/15"
                            : "border-black/12 bg-white text-[#191919] hover:bg-black/4",
                        )}
                      >
                        Replay
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </section>
  );
}
