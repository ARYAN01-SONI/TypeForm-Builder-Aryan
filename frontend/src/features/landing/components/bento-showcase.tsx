"use client";

import { motion } from "framer-motion";
import {
  BarChart3,
  CreditCard,
  GitBranch,
  Palette,
  Sparkles,
  UploadCloud,
  Webhook,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { useLandingTheme } from "./landing-theme";

const THEMES = [
  {
    name: "Typeform Cream",
    bg: "#FAF8F5",
    text: "#191919",
    accent: "#0445AF",
    buttonText: "#FFFFFF",
  },
  {
    name: "Aurora",
    bg: "#13131E",
    text: "#FFFFFF",
    accent: "#7C3AED",
    buttonText: "#FFFFFF",
  },
  {
    name: "Emerald",
    bg: "#091B14",
    text: "#ECFDF5",
    accent: "#10B981",
    buttonText: "#091B14",
  },
  {
    name: "Sunset",
    bg: "#1F1016",
    text: "#FFF1F2",
    accent: "#F43F5E",
    buttonText: "#FFFFFF",
  },
];

export function BentoShowcase() {
  const [activeTheme, setActiveTheme] = useState(THEMES[0]!);
  const { mode, palette } = useLandingTheme();
  const isLight = mode === "light";

  return (
    <section
      id="features"
      className={cn(
        "py-20 transition-colors duration-300 sm:py-28",
        isLight ? "bg-[#FAF8F5] text-[#191919]" : "bg-[#07070B] text-white",
      )}
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 20, filter: "blur(6px)" }}
          whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.55 }}
          className="max-w-2xl"
        >
          <span
            style={{ color: palette.accent }}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-semibold",
              isLight ? "border-[#191919]/10 bg-white shadow-xs" : "border-white/12 bg-white/6",
            )}
          >
            <Sparkles className="size-3.5" /> Everything included
          </span>
          <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
            Designed to delight respondents and give creators superpowers.
          </h2>
        </motion.div>

        <div id="themes" className="mt-12 grid gap-5 lg:grid-cols-12">
          {/* Card 1: Live Interactive Theme Switcher */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.5 }}
            className={cn(
              "flex flex-col justify-between rounded-[2.5rem] border p-7 backdrop-blur-xl lg:col-span-7",
              isLight
                ? "border-[#191919]/10 bg-white shadow-sm"
                : "border-white/12 bg-white/5",
            )}
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <span
                  style={{ color: palette.accent }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider"
                >
                  <Palette className="size-3.5" /> Live Brand Themes
                </span>
                <h3 className="mt-2 text-2xl font-semibold">Match your brand in one click</h3>
                <p
                  className={cn(
                    "mt-1.5 max-w-md text-sm",
                    isLight ? "text-[#191919]/65" : "text-white/65",
                  )}
                >
                  Swap palettes live with automatic WCAG contrast checks. Click a pill below to
                  preview it instantly.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {THEMES.map((t) => (
                  <button
                    key={t.name}
                    type="button"
                    onClick={() => setActiveTheme(t)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition",
                      activeTheme.name === t.name
                        ? isLight
                          ? "border-[#191919] bg-[#191919] text-white"
                          : "border-white bg-white text-[#07070B]"
                        : isLight
                          ? "border-[#191919]/15 bg-[#FAF8F5] text-[#191919]/75 hover:bg-[#191919]/5"
                          : "border-white/15 bg-white/6 text-white/80 hover:bg-white/12",
                    )}
                  >
                    <span
                      className="size-2.5 rounded-full"
                      style={{ backgroundColor: t.accent }}
                    />
                    {t.name}
                  </button>
                ))}
              </div>
            </div>

            <div
              style={{
                backgroundColor: activeTheme.bg,
                color: activeTheme.text,
              }}
              className="mt-6 rounded-[1.75rem] border border-black/10 p-6 shadow-lg transition-colors duration-300"
            >
              <p className="text-xs font-semibold uppercase tracking-wider opacity-60">
                Question 02
              </p>
              <p className="mt-2 text-lg font-medium">Which plan fits your team best?</p>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {["Starter · Free", "Pro · $29/mo"].map((opt, i) => (
                  <div
                    key={opt}
                    style={{ borderColor: `${activeTheme.accent}66` }}
                    className="flex items-center gap-2.5 rounded-full border bg-black/5 px-4 py-2.5 text-sm font-medium"
                  >
                    <span
                      style={{
                        backgroundColor: i === 1 ? activeTheme.accent : "transparent",
                        color: i === 1 ? activeTheme.buttonText : activeTheme.accent,
                        borderColor: activeTheme.accent,
                      }}
                      className="grid size-5 place-items-center rounded-full border text-[11px] font-bold"
                    >
                      {i === 0 ? "A" : "B"}
                    </span>
                    {opt}
                  </div>
                ))}
              </div>
              <button
                type="button"
                style={{
                  backgroundColor: activeTheme.accent,
                  color: activeTheme.buttonText,
                }}
                className="mt-4 rounded-full px-5 py-2 text-xs font-semibold transition-transform hover:scale-[1.03]"
              >
                Continue →
              </button>
            </div>
          </motion.div>

          {/* Card 2: Branching Logic */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.5, delay: 0.08 }}
            className={cn(
              "flex flex-col justify-between rounded-[2.5rem] border p-7 backdrop-blur-xl lg:col-span-5",
              isLight
                ? "border-[#191919]/10 bg-white shadow-sm"
                : "border-white/12 bg-gradient-to-br from-white/8 to-white/3",
            )}
          >
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-500">
                <GitBranch className="size-3.5" /> Conditional Logic
              </span>
              <h3 className="mt-2 text-2xl font-semibold">Smart branching paths</h3>
              <p
                className={cn(
                  "mt-1.5 text-sm",
                  isLight ? "text-[#191919]/65" : "text-white/65",
                )}
              >
                Route respondents dynamically based on answers—skip irrelevant questions and boost
                conversions.
              </p>
            </div>

            <div
              className={cn(
                "mt-6 space-y-2.5 rounded-[1.75rem] border p-4 text-xs",
                isLight ? "border-[#191919]/10 bg-[#FAF8F5]" : "border-white/12 bg-black/40",
              )}
            >
              <div
                className={cn(
                  "flex items-center justify-between rounded-full px-4 py-2",
                  isLight ? "bg-white shadow-xs" : "bg-white/10",
                )}
              >
                <span className="font-medium">Q1 · Company size?</span>
                <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-amber-600 dark:text-amber-300">
                  Branch
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5">
                  <p className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-300">
                    If &gt; 50 people
                  </p>
                  <p className="mt-0.5 font-medium">→ Enterprise Demo</p>
                </div>
                <div className="rounded-2xl border border-sky-500/30 bg-sky-500/10 px-3 py-2.5">
                  <p className="text-[10px] font-semibold text-sky-600 dark:text-sky-300">
                    Otherwise
                  </p>
                  <p className="mt-0.5 font-medium">→ Self-Serve Trial</p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Card 3: Real-time Analytics */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.5, delay: 0.12 }}
            className={cn(
              "rounded-[2.5rem] border p-7 backdrop-blur-xl lg:col-span-5",
              isLight
                ? "border-[#191919]/10 bg-white shadow-sm"
                : "border-white/12 bg-white/5",
            )}
          >
            <span
              style={{ color: palette.accent }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider"
            >
              <BarChart3 className="size-3.5" /> Live Insights
            </span>
            <h3 className="mt-2 text-2xl font-semibold">Drop-off &amp; response analytics</h3>
            <p className={cn("mt-1.5 text-sm", isLight ? "text-[#191919]/65" : "text-white/65")}>
              Inspect per-question summaries, completion rates, and export clean CSVs anytime.
            </p>
            <div
              className={cn(
                "mt-6 flex items-end gap-2.5 rounded-[1.75rem] border p-5",
                isLight ? "border-[#191919]/10 bg-[#FAF8F5]" : "border-white/10 bg-black/40",
              )}
            >
              {[42, 68, 84, 61, 95, 78, 92].map((h, i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
                  <motion.div
                    initial={{ height: 0 }}
                    whileInView={{ height: `${h}px` }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.55, delay: i * 0.05 }}
                    style={{ backgroundColor: palette.accent }}
                    className="w-full rounded-full"
                  />
                  <span
                    className={cn(
                      "text-[10px] font-medium",
                      isLight ? "text-[#191919]/55" : "text-white/50",
                    )}
                  >
                    Q{i + 1}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Card 4: Payments, Uploads & Webhooks */}
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.5, delay: 0.16 }}
            className={cn(
              "flex flex-col justify-between rounded-[2.5rem] border p-7 backdrop-blur-xl lg:col-span-7",
              isLight
                ? "border-[#191919]/10 bg-gradient-to-br from-emerald-50 to-sky-50 shadow-sm"
                : "border-white/12 bg-gradient-to-br from-emerald-500/12 to-cyan-500/5",
            )}
          >
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                <Webhook className="size-3.5" /> Full-Stack Workflows
              </span>
              <h3 className="mt-2 text-2xl font-semibold">
                Payments, file uploads &amp; 8+ native integrations
              </h3>
              <p
                className={cn(
                  "mt-1.5 max-w-lg text-sm",
                  isLight ? "text-[#191919]/70" : "text-white/70",
                )}
              >
                Zero &ldquo;coming soon&rdquo; dead ends. Collect card payments, accept
                drag-and-drop files, and fire signed webhooks to Slack, Notion, or Google Sheets.
              </p>
            </div>
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              <div
                className={cn(
                  "rounded-3xl border p-4",
                  isLight ? "border-[#191919]/10 bg-white" : "border-white/10 bg-black/35",
                )}
              >
                <CreditCard className="size-5 text-emerald-500" />
                <p className="mt-2.5 text-sm font-semibold">Payments</p>
                <p className={cn("mt-0.5 text-xs", isLight ? "text-[#191919]/60" : "text-white/60")}>
                  Multi-currency checkout
                </p>
              </div>
              <div
                className={cn(
                  "rounded-3xl border p-4",
                  isLight ? "border-[#191919]/10 bg-white" : "border-white/10 bg-black/35",
                )}
              >
                <UploadCloud className="size-5 text-sky-500" />
                <p className="mt-2.5 text-sm font-semibold">File Uploads</p>
                <p className={cn("mt-0.5 text-xs", isLight ? "text-[#191919]/60" : "text-white/60")}>
                  Drag &amp; drop with limits
                </p>
              </div>
              <div
                className={cn(
                  "rounded-3xl border p-4",
                  isLight ? "border-[#191919]/10 bg-white" : "border-white/10 bg-black/35",
                )}
              >
                <Webhook className="size-5 text-violet-500" />
                <p className="mt-2.5 text-sm font-semibold">Webhooks</p>
                <p className={cn("mt-0.5 text-xs", isLight ? "text-[#191919]/60" : "text-white/60")}>
                  Signed JSON &amp; logs
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
