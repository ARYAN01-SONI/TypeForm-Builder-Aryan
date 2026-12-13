"use client";

import { motion } from "framer-motion";
import { ArrowRight, Briefcase, CalendarCheck, MessageSquareHeart, Rocket } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useLandingTheme } from "./landing-theme";

const TEMPLATES = [
  {
    title: "Customer Feedback & NPS",
    category: "Product",
    questions: "6 questions · 1 min",
    description:
      "Measure satisfaction with rating scales, conditional follow-ups, and Slack alerts.",
    icon: MessageSquareHeart,
    tintLight: "bg-blue-50 text-blue-600",
    tintDark: "bg-blue-500/20 text-sky-300",
  },
  {
    title: "Product Waitlist & Beta",
    category: "Growth",
    questions: "5 questions · 45 sec",
    description:
      "Capture qualified signups with email validation, role branching, and Sheets sync.",
    icon: Rocket,
    tintLight: "bg-emerald-50 text-emerald-600",
    tintDark: "bg-emerald-500/20 text-emerald-300",
  },
  {
    title: "Engineering Candidate Intake",
    category: "Hiring",
    questions: "7 questions · 2 min",
    description: "Collect GitHub links, resume file uploads, and availability in one smooth flow.",
    icon: Briefcase,
    tintLight: "bg-rose-50 text-rose-600",
    tintDark: "bg-rose-500/20 text-rose-300",
  },
  {
    title: "Event RSVP & Ticket Checkout",
    category: "Events",
    questions: "5 questions · 1 min",
    description: "Confirm attendance, dietary choices, and collect registration payments inline.",
    icon: CalendarCheck,
    tintLight: "bg-violet-50 text-violet-600",
    tintDark: "bg-violet-500/20 text-violet-300",
  },
];

export function TemplatesSection() {
  const { mode, palette } = useLandingTheme();
  const isLight = mode === "light";

  return (
    <section
      id="templates"
      className={cn(
        "py-20 transition-colors duration-300 sm:py-24",
        isLight ? "bg-white text-[#191919]" : "bg-[#0B0B11] text-white",
      )}
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-xl">
            <p
              style={{ color: palette.accent }}
              className="text-xs font-semibold tracking-wider uppercase"
            >
              Ready-to-use templates
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Start from a proven flow
            </h2>
          </div>
          <Link
            href="/workspace"
            style={{ color: palette.accent }}
            className="inline-flex items-center gap-1.5 text-sm font-semibold hover:underline"
          >
            Open workspace <ArrowRight className="size-4" />
          </Link>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {TEMPLATES.map((tpl, idx) => {
            const Icon = tpl.icon;
            return (
              <motion.div
                key={tpl.title}
                initial={{ opacity: 0, y: 20, scale: 0.97 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: 0.45, delay: idx * 0.06 }}
                className={cn(
                  "group flex flex-col justify-between rounded-[2rem] border p-6 backdrop-blur-xl transition-all hover:-translate-y-1.5",
                  isLight
                    ? "border-[#191919]/10 bg-[#FAF8F5] shadow-xs hover:border-[#191919]/25 hover:shadow-md"
                    : "border-white/12 bg-white/5 hover:border-white/25 hover:bg-white/8",
                )}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span
                      className={cn(
                        "grid size-11 place-items-center rounded-full",
                        isLight ? tpl.tintLight : tpl.tintDark,
                      )}
                    >
                      <Icon className="size-5" />
                    </span>
                    <span
                      className={cn(
                        "rounded-full border px-3 py-0.5 text-[11px] font-medium",
                        isLight
                          ? "border-[#191919]/10 bg-white text-[#191919]/75"
                          : "border-white/10 bg-white/6 text-white/75",
                      )}
                    >
                      {tpl.category}
                    </span>
                  </div>
                  <h3 className="mt-5 text-base font-semibold">{tpl.title}</h3>
                  <p
                    className={cn(
                      "mt-1.5 text-sm",
                      isLight ? "text-[#191919]/65" : "text-white/60",
                    )}
                  >
                    {tpl.description}
                  </p>
                </div>
                <div
                  className={cn(
                    "mt-6 flex items-center justify-between border-t pt-4",
                    isLight ? "border-[#191919]/10" : "border-white/10",
                  )}
                >
                  <span className={cn("text-xs", isLight ? "text-[#191919]/50" : "text-white/45")}>
                    {tpl.questions}
                  </span>
                  <Link
                    href="/workspace"
                    style={{ color: palette.accent }}
                    className="inline-flex items-center gap-1 text-xs font-semibold group-hover:underline"
                  >
                    Use template <ArrowRight className="size-3.5" />
                  </Link>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
