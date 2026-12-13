"use client";

import { motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { useLandingTheme } from "./landing-theme";

const STATS = [
  { value: "3.2x", label: "Higher completion rate vs static forms" },
  { value: "10+", label: "Interactive question & payment blocks" },
  { value: "< 90s", label: "Average time to build & publish" },
  { value: "7+", label: "Built-in languages with Voice & QR" },
];

const FAQS = [
  {
    q: "Do respondents need an account to fill out my form?",
    a: "No! Once you publish a form, anyone with the public link or QR code can respond immediately on desktop or mobile in their preferred language.",
  },
  {
    q: "How does Voice Mode work?",
    a: "Respondents can click the microphone icon on text fields to speak their answers, or toggle Voice Read-Aloud in the bottom bar to hear questions spoken automatically.",
  },
  {
    q: "Is Formflow free?",
    a: "Yes. Every feature is free: unlimited forms and questions, logic jumps, custom themes, QR sharing and CSV export.",
  },
];

export function StatsAndFaq() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const { mode, palette } = useLandingTheme();
  const isLight = mode === "light";

  return (
    <section
      className={cn(
        "py-20 transition-colors duration-300 sm:py-24",
        isLight ? "bg-[#FAF8F5] text-[#191919]" : "bg-[#07070B] text-white",
      )}
    >
      <div className="mx-auto max-w-6xl space-y-20 px-4 sm:px-6">
        {/* Animated Stats Pill Strip */}
        <div
          className={cn(
            "grid gap-6 rounded-[2.5rem] border p-8 backdrop-blur-xl sm:grid-cols-2 lg:grid-cols-4",
            isLight ? "border-[#191919]/10 bg-white shadow-sm" : "border-white/12 bg-white/5",
          )}
        >
          {STATS.map((s, idx) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.45, delay: idx * 0.06 }}
            >
              <p
                style={{ color: palette.accent }}
                className="text-3xl font-bold tracking-tight sm:text-4xl"
              >
                {s.value}
              </p>
              <p
                className={cn(
                  "mt-1.5 text-xs font-medium",
                  isLight ? "text-[#191919]/65" : "text-white/60",
                )}
              >
                {s.label}
              </p>
            </motion.div>
          ))}
        </div>

        {/* FAQ */}
        <div className="mx-auto max-w-3xl">
          <h2 className="text-center text-2xl font-semibold tracking-tight sm:text-3xl">
            Frequently asked questions
          </h2>
          <div
            className={cn(
              "mt-8 divide-y rounded-[2rem] border px-6 backdrop-blur-xl",
              isLight
                ? "divide-[#191919]/10 border-[#191919]/10 bg-white shadow-sm"
                : "divide-white/10 border-white/12 bg-white/5",
            )}
          >
            {FAQS.map((item, idx) => {
              const open = openFaq === idx;
              return (
                <div key={item.q} className="py-4">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 text-left text-sm font-semibold"
                  >
                    {item.q}
                    <ChevronDown
                      className={cn("size-4 shrink-0 transition-transform", open && "rotate-180")}
                    />
                  </button>
                  {open && (
                    <p
                      className={cn(
                        "mt-2.5 text-sm leading-relaxed",
                        isLight ? "text-[#191919]/65" : "text-white/65",
                      )}
                    >
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
