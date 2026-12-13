"use client";

import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/common/logo";
import { cn } from "@/lib/utils";
import { useLandingTheme } from "./landing-theme";

export function CtaFooter() {
  const { mode, palette } = useLandingTheme();
  const isLight = mode === "light";

  return (
    <footer
      className={cn(
        "transition-colors duration-300",
        isLight ? "bg-white text-[#191919]" : "bg-[#130D17] text-white",
      )}
    >
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className={cn(
            "relative overflow-hidden rounded-[2.75rem] border p-8 text-center backdrop-blur-2xl sm:p-14",
            isLight
              ? "border-[#191919]/10 bg-[#FAF8F5] shadow-sm"
              : "border-white/15 bg-gradient-to-br from-white/10 to-white/4",
          )}
        >
          <div
            aria-hidden
            style={{ backgroundColor: palette.accent }}
            className="pointer-events-none absolute -top-24 left-1/2 size-80 -translate-x-1/2 rounded-full opacity-20 blur-3xl"
          />
          <h2 className="relative mx-auto max-w-2xl text-3xl font-semibold tracking-tight sm:text-5xl">
            Ready to build forms people actually enjoy finishing?
          </h2>
          <p
            className={cn(
              "relative mx-auto mt-4 max-w-lg text-sm sm:text-base",
              isLight ? "text-[#191919]/70" : "text-white/70",
            )}
          >
            Launch your first conversational form in seconds, link your Google or GitHub account,
            and watch completion rates climb.
          </p>
          <div className="relative mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              href="/workspace"
              style={{ backgroundColor: palette.accent }}
              className="inline-flex h-12 items-center gap-2 rounded-full px-7 text-sm font-semibold text-white shadow-lg transition hover:brightness-110"
            >
              Open Workspace <ArrowRight className="size-4" />
            </Link>
            <Link
              href="/signup"
              className={cn(
                "inline-flex h-12 items-center gap-2 rounded-full border px-7 text-sm font-medium transition",
                isLight
                  ? "border-[#191919]/15 bg-white text-[#191919] hover:bg-[#191919]/5"
                  : "border-white/20 bg-white/8 text-white hover:bg-white/14",
              )}
            >
              Create free account
            </Link>
          </div>
        </motion.div>

        <div
          className={cn(
            "mt-16 grid gap-8 border-t pt-10 text-sm sm:grid-cols-2 lg:grid-cols-4",
            isLight ? "border-[#191919]/10" : "border-white/10",
          )}
        >
          <div>
            <Logo inverted={!isLight} className={isLight ? "text-[#191919]" : "text-white"} />
            <p
              className={cn(
                "mt-3 text-xs leading-relaxed",
                isLight ? "text-[#191919]/60" : "text-white/55",
              )}
            >
              Conversational forms, 7+ languages, voice input, QR sharing, conditional branching,
              payments, and real-time integrations.
            </p>
          </div>
          <div>
            <p className="font-semibold">Product</p>
            <ul
              className={cn(
                "mt-3 space-y-2 text-xs",
                isLight ? "text-[#191919]/65" : "text-white/60",
              )}
            >
              <li>
                <a href="#video-demo" className="hover:underline">
                  Product Tour
                </a>
              </li>
              <li>
                <a href="#features" className="hover:underline">
                  Features &amp; Themes
                </a>
              </li>
              <li>
                <a href="#templates" className="hover:underline">
                  Templates
                </a>
              </li>
            </ul>
          </div>
          <div>
            <p className="font-semibold">Workspace</p>
            <ul
              className={cn(
                "mt-3 space-y-2 text-xs",
                isLight ? "text-[#191919]/65" : "text-white/60",
              )}
            >
              <li>
                <Link href="/workspace" className="hover:underline">
                  My Workspace
                </Link>
              </li>
              <li>
                <Link href="/account" className="hover:underline">
                  Linked Accounts
                </Link>
              </li>
              <li>
                <Link href="/account" className="hover:underline">
                  API Keys
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="font-semibold">Account</p>
            <ul
              className={cn(
                "mt-3 space-y-2 text-xs",
                isLight ? "text-[#191919]/65" : "text-white/60",
              )}
            >
              <li>
                <Link href="/login" className="hover:underline">
                  Log in
                </Link>
              </li>
              <li>
                <Link href="/signup" className="hover:underline">
                  Sign up free
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
