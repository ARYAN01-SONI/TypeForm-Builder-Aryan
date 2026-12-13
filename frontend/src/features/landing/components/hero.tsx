"use client";

import { motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  GitBranch,
  MessageSquare,
  Sparkles,
} from "lucide-react";
import { Lora } from "next/font/google";
import Link from "next/link";
import { useState } from "react";
import { useT } from "@/lib/i18n/i18n-store";
import { cn } from "@/lib/utils";
import { useLandingTheme } from "./landing-theme";

const lora = Lora({ subsets: ["latin"], weight: ["400", "500"], preload: false });

const CARD_CHOICES = [
  { key: "A", label: "Power Hour HIIT" },
  { key: "B", label: "Strength & Core" },
  { key: "C", label: "AI Lead Capture" },
];

export function HeroSection() {
  const { mode } = useLandingTheme();
  const { meta } = useT();
  const isDark = mode === "dark";

  const [selectedChoice, setSelectedChoice] = useState<string>("Power Hour HIIT");
  const [promptText, setPromptText] = useState(
    "Build a lead generation form for my business, FitGo.",
  );

  return (
    <section
      dir={meta.dir}
      className={cn(
        "relative overflow-hidden pt-10 pb-20 transition-colors duration-300 sm:pt-16 sm:pb-28",
        isDark
          ? "bg-[radial-gradient(ellipse_90%_55%_at_50%_0%,rgba(139,92,246,0.22),transparent_65%),linear-gradient(180deg,#372738_0%,#251A28_58%,#17101B_100%)] text-white"
          : "bg-gradient-to-b from-[#F3ECFF] via-[#F9F6FF] to-[#FAF8F5] text-[#191919]",
      )}
    >
      {/* Subtle animated purple-magenta ambient glow */}
      <motion.div
        aria-hidden
        animate={{
          scale: [1, 1.08, 1],
          opacity: [0.45, 0.7, 0.45],
        }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute top-1/2 left-1/2 h-[420px] w-[780px] -translate-x-1/2 -translate-y-1/4 rounded-full bg-fuchsia-600/15 blur-[130px]"
      />

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
        {/* Centered Editorial Hero */}
        <div className="mx-auto max-w-3xl text-center">
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              "text-[11px] font-semibold tracking-[0.22em] uppercase",
              isDark ? "text-white/80" : "text-[#5B21B6]",
            )}
          >
            AI FORMS &amp; WORKFLOWS
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 18, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.6, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
            style={{ fontFamily: lora.style.fontFamily }}
            className={cn(
              "mt-4 text-4xl leading-[1.05] font-normal tracking-[-0.02em] sm:text-6xl lg:text-[74px]",
              isDark ? "text-white" : "text-[#191919]",
            )}
          >
            The form is only
            <br />
            the beginning
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              "mx-auto mt-5 max-w-xl text-base leading-relaxed sm:text-lg",
              isDark ? "text-white/75" : "text-[#191919]/70",
            )}
          >
            Collect, analyze, and act on customer data with the complete platform for AI forms
            &amp; workflows.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="mt-8 flex flex-wrap items-center justify-center gap-3"
          >
            <Link
              href="/signup"
              className={cn(
                "inline-flex items-center gap-2 rounded-xl px-7 py-3.5 text-sm font-semibold shadow-lg transition hover:scale-[1.03] active:scale-[0.99]",
                isDark
                  ? "bg-white text-[#191919] hover:bg-white/95"
                  : "bg-[#191919] text-white hover:bg-[#333]",
              )}
            >
              Get started—it&apos;s free
            </Link>
            <a
              href="#video-demo"
              className={cn(
                "group inline-flex items-center gap-1.5 rounded-xl border px-5 py-3.5 text-sm font-medium transition",
                isDark
                  ? "border-white/18 bg-white/8 text-white/90 hover:bg-white/14"
                  : "border-[#191919]/15 bg-white/70 text-[#191919] hover:bg-white",
              )}
            >
              See it in action{" "}
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </a>
          </motion.div>
        </div>

        {/* 3-Card Product Preview Strip matching real Typeform Hero */}
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.26, ease: [0.22, 1, 0.36, 1] }}
          className="mt-14 grid gap-5 md:grid-cols-3"
        >
          {/* Left Card: AI Prompt Builder */}
          <motion.div
            whileHover={{ y: -5 }}
            transition={{ type: "spring", stiffness: 280, damping: 22 }}
            className={cn(
              "group relative overflow-hidden rounded-2xl border p-5 backdrop-blur-xl transition-shadow",
              isDark
                ? "border-white/15 bg-[#2A1F2E]/85 shadow-[0_24px_60px_-15px_rgba(168,85,247,0.35)]"
                : "border-[#191919]/10 bg-white/90 shadow-lg",
            )}
          >
            <div
              aria-hidden
              className="pointer-events-none absolute -top-12 -right-12 h-36 w-36 rounded-full bg-fuchsia-500/35 blur-2xl transition-transform duration-500 group-hover:scale-125"
            />
            <div className="relative flex items-center justify-between">
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium",
                  isDark ? "bg-violet-500/20 text-violet-200" : "bg-violet-100 text-violet-800",
                )}
              >
                <Sparkles className="size-3" /> AI Form Creator
              </span>
              <span className="text-[11px] opacity-55">Step 1</span>
            </div>
            <div
              className={cn(
                "relative mt-6 rounded-xl border p-3.5",
                isDark ? "border-white/12 bg-black/25" : "border-black/10 bg-[#FAF8F5]",
              )}
            >
              <textarea
                value={promptText}
                onChange={(e) => setPromptText(e.target.value)}
                rows={2}
                aria-label="AI form prompt"
                className={cn(
                  "w-full resize-none bg-transparent text-sm leading-snug outline-none",
                  isDark ? "text-white/90" : "text-[#191919]",
                )}
              />
              <div className="mt-3 flex items-center justify-between">
                <span className="text-[11px] opacity-50">8 question types</span>
                <Link
                  href="/workspace"
                  className="inline-flex items-center gap-1 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-violet-500"
                >
                  Generate <ArrowRight className="size-3" />
                </Link>
              </div>
            </div>
          </motion.div>

          {/* Center Card: Featured Live Conversational Card */}
          <motion.div
            whileHover={{ y: -6 }}
            transition={{ type: "spring", stiffness: 280, damping: 22 }}
            className={cn(
              "group relative overflow-hidden rounded-2xl border p-3 backdrop-blur-xl transition-shadow",
              isDark
                ? "border-white/20 bg-[#2C2030]/90 shadow-[0_28px_70px_-12px_rgba(192,132,252,0.45)]"
                : "border-[#191919]/10 bg-white shadow-xl",
            )}
          >
            <div
              aria-hidden
              className="pointer-events-none absolute -top-10 -left-10 h-32 w-32 rounded-full bg-amber-300/25 blur-2xl transition-transform duration-500 group-hover:scale-125"
            />
            <div className="relative flex h-full flex-col justify-between rounded-xl bg-gradient-to-br from-[#D4BE46] via-[#C3AC39] to-[#A48D23] p-5 text-[#191919]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold tracking-tight opacity-85">FitGo</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-black/10 px-2.5 py-0.5 text-[10px] font-semibold">
                  <span className="size-1.5 animate-pulse rounded-full bg-emerald-800" />
                  Live preview
                </span>
              </div>

              <div className="my-3">
                <p className="text-base leading-snug font-semibold">
                  Try similar HIIT classes:
                </p>
                <div className="mt-2.5 space-y-1.5">
                  {CARD_CHOICES.map((opt) => {
                    const active = selectedChoice === opt.label;
                    return (
                      <motion.button
                        key={opt.key}
                        type="button"
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setSelectedChoice(opt.label)}
                        className={cn(
                          "flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-left text-xs font-medium transition",
                          active
                            ? "border-[#191919] bg-[#191919] text-white shadow-sm"
                            : "border-black/15 bg-white/35 text-[#191919] hover:bg-white/55",
                        )}
                      >
                        <span className="flex items-center gap-2">
                          <span className="grid size-4 place-items-center rounded bg-black/10 text-[10px] font-bold">
                            {opt.key}
                          </span>
                          {opt.label}
                        </span>
                        {active && <Check className="size-3" />}
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] font-medium opacity-75">
                  Selected: {selectedChoice}
                </span>
                <Link
                  href="/to/feedback"
                  className="inline-flex items-center gap-1 rounded-md bg-[#191919] px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-black"
                >
                  Try live <ArrowRight className="size-3" />
                </Link>
              </div>
            </div>
          </motion.div>

          {/* Right Card: Workflow & Logic */}
          <motion.div
            whileHover={{ y: -5 }}
            transition={{ type: "spring", stiffness: 280, damping: 22 }}
            className={cn(
              "group relative overflow-hidden rounded-2xl border p-5 backdrop-blur-xl transition-shadow",
              isDark
                ? "border-white/15 bg-[#2A1F2E]/85 shadow-[0_24px_60px_-15px_rgba(168,85,247,0.35)]"
                : "border-[#191919]/10 bg-white/90 shadow-lg",
            )}
          >
            <div
              aria-hidden
              className="pointer-events-none absolute -top-12 -right-12 h-40 w-40 rounded-full bg-purple-500/40 blur-2xl transition-transform duration-500 group-hover:scale-125"
            />
            <div className="relative flex items-center justify-between">
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium",
                  isDark ? "bg-fuchsia-500/20 text-fuchsia-200" : "bg-fuchsia-100 text-fuchsia-800",
                )}
              >
                <GitBranch className="size-3" /> Workflow Logic
              </span>
              <span className="text-[11px] opacity-55">Automated</span>
            </div>

            <div className="relative mt-5 space-y-2.5">
              <motion.div
                key={selectedChoice}
                initial={{ opacity: 0.5, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.25 }}
                className={cn(
                  "rounded-xl border px-3.5 py-2.5 text-xs",
                  isDark ? "border-white/12 bg-black/25" : "border-black/10 bg-[#FAF8F5]",
                )}
              >
                <span className="opacity-60">If answer is</span>{" "}
                <strong className={isDark ? "text-violet-300" : "text-violet-700"}>
                  {selectedChoice}
                </strong>
              </motion.div>
              <div className="flex justify-center">
                <span
                  className={cn(
                    "h-3 w-px",
                    isDark ? "bg-white/25" : "bg-black/20",
                  )}
                />
              </div>
              <div
                className={cn(
                  "flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs",
                  isDark ? "border-white/15 bg-white/8" : "border-black/10 bg-white",
                )}
              >
                <span className="flex items-center gap-2 font-medium">
                  <MessageSquare
                    className={cn("size-3.5", isDark ? "text-violet-300" : "text-violet-600")}
                  />
                  Send SMS reminder
                </span>
                <Link
                  href="/workspace"
                  className={cn(
                    "text-[11px] font-semibold hover:underline",
                    isDark ? "text-violet-300" : "text-violet-700",
                  )}
                >
                  Open →
                </Link>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
