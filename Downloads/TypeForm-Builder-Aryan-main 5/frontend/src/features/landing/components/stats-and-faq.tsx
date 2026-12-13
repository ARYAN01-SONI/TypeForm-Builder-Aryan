"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { useLandingTheme } from "./landing-theme";

const STATS = [
  { value: "3.2x", label: "Higher completion rate vs static forms" },
  { value: "10+", label: "Interactive question & payment blocks" },
  { value: "< 90s", label: "Average time to build & publish" },
  { value: "7+", label: "Built-in languages with Voice & QR" },
];

const PLANS = [
  {
    name: "Starter",
    price: "$0",
    period: "forever",
    description: "Everything you need to build, share with QR, and collect responses.",
    features: [
      "Unlimited forms & questions",
      "QR code & iframe embed sharing",
      "Voice input & read-aloud mode",
      "Multi-language UI & CSV export",
    ],
    cta: "Start free",
    href: "/workspace",
    highlighted: false,
  },
  {
    name: "Pro",
    price: "$29",
    period: "per month",
    description: "For growing teams automating leads, payments, and custom branding.",
    features: [
      "Everything in Starter",
      "Slack, Google Sheets & Notion sync",
      "Signed custom webhooks & API keys",
      "Payment collection & file uploads",
    ],
    cta: "Try Pro in workspace",
    href: "/signup",
    highlighted: true,
  },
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
    q: "Can I connect Google, GitHub, Slack, or Google Sheets?",
    a: "Yes. Manage your OAuth Linked Accounts under Account Settings and wire per-form Slack, Sheets, Notion, and Webhook triggers in the Connect tab.",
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
        isLight ? "bg-[#FAF8F5] text-[#191919]" : "bg-[#17101B] text-white",
      )}
    >
      <div className="mx-auto max-w-6xl space-y-20 px-4 sm:px-6">
        {/* Animated Stats Pill Strip */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.5 }}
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
        </motion.div>

        {/* Pricing */}
        <div id="pricing">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.5 }}
            className="mx-auto max-w-xl text-center"
          >
            <p
              style={{ color: palette.accent }}
              className="text-xs font-semibold uppercase tracking-wider"
            >
              Simple pricing
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Start free, scale when you need to
            </h2>
          </motion.div>

          <div className="mx-auto mt-10 grid max-w-4xl gap-6 md:grid-cols-2">
            {PLANS.map((plan, idx) => (
              <motion.div
                key={plan.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                whileHover={{ y: -4 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: 0.45, delay: idx * 0.08 }}
                className={cn(
                  "flex flex-col justify-between rounded-[2.5rem] border p-8 backdrop-blur-xl transition-shadow",
                  plan.highlighted
                    ? isLight
                      ? "border-[#191919]/20 bg-white shadow-xl"
                      : "border-white/25 bg-gradient-to-br from-white/12 to-white/5 shadow-2xl"
                    : isLight
                      ? "border-[#191919]/10 bg-white/75"
                      : "border-white/10 bg-white/4",
                )}
              >
                <div>
                  <h3 className="text-lg font-semibold">{plan.name}</h3>
                  <div className="mt-3 flex items-baseline gap-1.5">
                    <span className="text-4xl font-bold">{plan.price}</span>
                    <span className={isLight ? "text-[#191919]/55" : "text-white/55"}>
                      / {plan.period}
                    </span>
                  </div>
                  <p
                    className={cn(
                      "mt-2 text-sm",
                      isLight ? "text-[#191919]/65" : "text-white/65",
                    )}
                  >
                    {plan.description}
                  </p>
                  <ul className="mt-6 space-y-2.5 text-sm">
                    {plan.features.map((f) => (
                      <li
                        key={f}
                        className={cn(
                          "flex items-center gap-2.5",
                          isLight ? "text-[#191919]/85" : "text-white/85",
                        )}
                      >
                        <Check className="size-4 shrink-0 text-emerald-500" />
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  href={plan.href}
                  style={plan.highlighted ? { backgroundColor: palette.accent } : undefined}
                  className={cn(
                    "mt-8 inline-flex h-11 items-center justify-center rounded-full text-sm font-semibold transition",
                    plan.highlighted
                      ? "text-white hover:brightness-110"
                      : isLight
                        ? "border border-[#191919]/15 bg-[#FAF8F5] text-[#191919] hover:bg-[#191919]/5"
                        : "border border-white/15 bg-white/10 text-white hover:bg-white/18",
                  )}
                >
                  {plan.cta}
                </Link>
              </motion.div>
            ))}
          </div>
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
                      className={cn(
                        "size-4 shrink-0 transition-transform duration-200",
                        open && "rotate-180",
                      )}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {open && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <p
                          className={cn(
                            "pt-2.5 text-sm leading-relaxed",
                            isLight ? "text-[#191919]/65" : "text-white/65",
                          )}
                        >
                          {item.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
