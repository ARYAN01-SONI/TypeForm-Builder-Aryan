"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, LogIn, Menu, Moon, Sun, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { LanguageSwitcher } from "@/components/common/language-switcher";
import { Logo } from "@/components/common/logo";
import { useAuthStore, useHydrated } from "@/lib/auth/auth-store";
import { useT } from "@/lib/i18n/i18n-store";
import { cn } from "@/lib/utils";
import { useLandingTheme } from "./landing-theme";

export function LandingNavbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const hydrated = useHydrated();
  const rawAuthenticated = useAuthStore((s) => s.user.isAuthenticated);
  const isAuthenticated = hydrated ? rawAuthenticated : false;
  const { mode, toggleMode } = useLandingTheme();
  const { t } = useT();
  const isLight = mode === "light";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <motion.header
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "sticky top-0 z-50 transition-all duration-300",
        scrolled
          ? isLight
            ? "border-b border-[#191919]/10 bg-white/85 shadow-xs backdrop-blur-xl"
            : "border-b border-white/10 bg-[#1B121F]/85 shadow-lg shadow-black/20 backdrop-blur-xl"
          : "bg-transparent",
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link href="/" className="shrink-0 transition-transform hover:scale-[1.02]">
          <Logo
            inverted={!isLight}
            className={cn(isLight ? "text-[#191919]" : "text-white")}
          />
        </Link>

        <nav
          className={cn(
            "hidden items-center gap-7 text-sm font-medium md:flex",
            isLight
              ? "text-[#191919]/75 [&>a:hover]:text-[#191919]"
              : "text-white/75 [&>a:hover]:text-white",
          )}
        >
          <a href="#video-demo" className="transition">
            {t.navTour}
          </a>
          <a href="#features" className="transition">
            {t.navFeatures}
          </a>
          <a href="#templates" className="transition">
            {t.navTemplates}
          </a>
          <a href="#pricing" className="transition">
            Pricing
          </a>
        </nav>

        <div className="flex items-center gap-2.5">
          <LanguageSwitcher compact dark={!isLight} />

          <button
            type="button"
            onClick={toggleMode}
            title={isLight ? "Switch to Purple Dark mode" : "Switch to Light mode"}
            className={cn(
              "hidden size-9 place-items-center rounded-full border transition sm:grid",
              isLight
                ? "border-[#191919]/15 bg-black/5 text-[#191919] hover:bg-black/10"
                : "border-white/15 bg-white/8 text-white/85 hover:bg-white/15",
            )}
          >
            {isLight ? <Moon className="size-4" /> : <Sun className="size-4" />}
          </button>

          {isAuthenticated ? (
            <div className="flex items-center gap-2">
              <Link
                href="/account"
                className={cn(
                  "hidden rounded-xl px-3 py-2 text-xs font-medium transition sm:inline-flex",
                  isLight
                    ? "text-[#191919]/80 hover:bg-black/5"
                    : "text-white/85 hover:bg-white/10",
                )}
              >
                {t.navLinked}
              </Link>
              <Link
                href="/workspace"
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold shadow-sm transition hover:scale-[1.02] sm:text-sm",
                  isLight
                    ? "bg-[#191919] text-white hover:bg-[#333]"
                    : "bg-white text-[#191919] hover:bg-white/90",
                )}
              >
                {t.workspace}
                <ArrowRight className="size-3.5" />
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium transition sm:text-sm",
                  isLight
                    ? "border-[#191919]/15 text-[#191919] hover:bg-black/5"
                    : "border-white/15 text-white/90 hover:bg-white/10",
                )}
              >
                <LogIn className="size-3.5 opacity-75" />
                {t.login}
              </Link>
              <Link
                href="/signup"
                className={cn(
                  "inline-flex items-center gap-1 rounded-xl px-4 py-2 text-xs font-semibold shadow-sm transition hover:scale-[1.02] sm:text-sm",
                  isLight
                    ? "bg-[#191919] text-white hover:bg-[#333]"
                    : "bg-white text-[#191919] hover:bg-white/90",
                )}
              >
                {t.getStarted}
              </Link>
            </div>
          )}

          <button
            type="button"
            aria-label="Toggle menu"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className={cn(
              "grid size-9 place-items-center rounded-full border md:hidden",
              isLight
                ? "border-[#191919]/15 text-[#191919]"
                : "border-white/15 text-white",
            )}
          >
            {mobileMenuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className={cn(
              "mx-4 mt-1 rounded-2xl border p-4 shadow-2xl backdrop-blur-2xl md:hidden",
              isLight
                ? "border-[#191919]/10 bg-white/95 text-[#191919]"
                : "border-white/15 bg-[#231828]/95 text-white",
            )}
          >
            <div className="flex flex-col gap-1.5 text-sm font-medium">
              <a
                href="#video-demo"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 hover:bg-white/10"
              >
                {t.navTour}
              </a>
              <a
                href="#features"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 hover:bg-white/10"
              >
                {t.navFeatures}
              </a>
              <a
                href="#templates"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 hover:bg-white/10"
              >
                {t.navTemplates}
              </a>
              <a
                href="#pricing"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 hover:bg-white/10"
              >
                Pricing
              </a>
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 hover:bg-white/10"
              >
                {t.login}
              </Link>
              <Link
                href="/workspace"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 hover:bg-white/10"
              >
                {t.workspace}
              </Link>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3">
              <span className="text-xs opacity-70">Theme</span>
              <button
                type="button"
                onClick={toggleMode}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1 text-xs font-medium"
              >
                {isLight ? <Moon className="size-3.5" /> : <Sun className="size-3.5" />}
                {isLight ? "Purple Dark" : "Light"}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
