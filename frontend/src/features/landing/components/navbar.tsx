"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, LayoutGrid, Menu, Moon, Palette, Sun, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { LanguageSwitcher } from "@/components/common/language-switcher";
import { Logo } from "@/components/common/logo";
import { useAuthStore } from "@/lib/auth/auth-store";
import { useT } from "@/lib/i18n/i18n-store";
import { cn } from "@/lib/utils";
import { LANDING_PALETTES, useLandingTheme } from "./landing-theme";

export function LandingNavbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isAuthenticated = useAuthStore((s) => s.user.isAuthenticated);
  const { palette, setPalette, mode, toggleMode } = useLandingTheme();
  const { t } = useT();
  const isDark = mode === "dark";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="sticky top-0 z-50 px-3 pt-3 sm:px-6">
      <div
        className={cn(
          "mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 rounded-full border px-4 transition-all duration-300 sm:px-5",
          isDark
            ? scrolled
              ? "border-white/15 bg-[#0C0C12]/85 text-white shadow-[0_12px_40px_rgba(0,0,0,0.45)] backdrop-blur-2xl"
              : "border-white/10 bg-[#0C0C12]/60 text-white backdrop-blur-xl"
            : scrolled
              ? "border-black/10 bg-white/85 text-[#191919] shadow-[0_12px_36px_rgba(0,0,0,0.08)] backdrop-blur-2xl"
              : "border-black/8 bg-white/65 text-[#191919] backdrop-blur-xl",
        )}
      >
        <Link href="/" className="shrink-0">
          <Logo className={isDark ? "text-white [&_span]:text-white" : undefined} />
        </Link>

        <nav
          aria-label="Primary"
          className={cn(
            "hidden items-center gap-5 text-xs font-medium lg:flex",
            isDark
              ? "text-white/70 [&_a:hover]:text-white"
              : "text-[#525255] [&_a:hover]:text-[#191919]",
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
          <Link href="/account" className="transition">
            {t.navLinked}
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          {/* Global Language Switcher */}
          <LanguageSwitcher dark={isDark} />

          {/* Light / Dark Mode Toggle */}
          <button
            type="button"
            onClick={toggleMode}
            aria-label={isDark ? "Switch to Light mode" : "Switch to Dark mode"}
            title={isDark ? "Light mode" : "Dark mode"}
            className={cn(
              "grid size-8 place-items-center rounded-full border transition",
              isDark
                ? "border-white/15 bg-white/8 text-amber-300 hover:bg-white/15"
                : "border-black/10 bg-white text-[#191919] hover:bg-black/5",
            )}
          >
            {isDark ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
          </button>

          {/* Accent Color Switcher */}
          <div
            className={cn(
              "hidden items-center gap-1 rounded-full border px-2 py-1 sm:flex",
              isDark ? "border-white/10 bg-white/5" : "border-black/8 bg-black/4",
            )}
            title="Switch accent theme"
          >
            <Palette className="mr-0.5 size-3 opacity-60" />
            {LANDING_PALETTES.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-label={`Switch to ${p.name} theme`}
                onClick={() => setPalette(p)}
                style={{ backgroundColor: p.accent }}
                className={cn(
                  "size-3.5 rounded-full transition-transform hover:scale-110",
                  palette.id === p.id
                    ? isDark
                      ? "ring-2 ring-white ring-offset-1 ring-offset-[#0C0C12]"
                      : "ring-2 ring-[#191919] ring-offset-1 ring-offset-white"
                    : "opacity-65",
                )}
              />
            ))}
          </div>

          {isAuthenticated ? (
            <Link
              href="/workspace"
              style={{ backgroundColor: palette.accent }}
              className="inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold text-white shadow-xs transition hover:brightness-110"
            >
              <LayoutGrid className="size-3.5" />
              <span className="hidden sm:inline">{t.workspace}</span>
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className={cn(
                  "hidden rounded-full px-3 py-1.5 text-xs font-medium transition sm:inline-flex",
                  isDark ? "text-white/80 hover:bg-white/10" : "text-[#191919] hover:bg-black/5",
                )}
              >
                {t.login}
              </Link>
              <Link
                href="/signup"
                style={{ backgroundColor: palette.accent }}
                className="inline-flex h-8 items-center gap-1 rounded-full px-3.5 text-xs font-semibold text-white shadow-xs transition hover:brightness-110"
              >
                {t.getStarted} <ArrowRight className="size-3" />
              </Link>
            </>
          )}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((o) => !o)}
            aria-label="Toggle navigation menu"
            className={cn(
              "grid size-8 place-items-center rounded-full border transition lg:hidden",
              isDark
                ? "border-white/15 bg-white/8 text-white hover:bg-white/15"
                : "border-black/10 bg-white text-[#191919] hover:bg-black/5",
            )}
          >
            {mobileMenuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className={cn(
              "mx-auto mt-2 max-w-6xl rounded-2xl border p-4 shadow-xl backdrop-blur-2xl lg:hidden",
              isDark
                ? "border-white/15 bg-[#120A24]/95 text-white"
                : "border-black/10 bg-white/95 text-[#191919]",
            )}
          >
            <nav className="flex flex-col gap-2 text-sm font-medium">
              <a
                href="#video-demo"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 hover:bg-black/5"
              >
                {t.navTour}
              </a>
              <a
                href="#features"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 hover:bg-black/5"
              >
                {t.navFeatures}
              </a>
              <a
                href="#templates"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 hover:bg-black/5"
              >
                {t.navTemplates}
              </a>
              <Link
                href="/account"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 hover:bg-black/5"
              >
                {t.navLinked}
              </Link>
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 hover:bg-black/5"
              >
                {t.login}
              </Link>
            </nav>
            <div className="mt-3 flex items-center justify-between border-t border-current/10 pt-3">
              <span className="text-xs opacity-70">Theme Accent</span>
              <div className="flex items-center gap-2">
                {LANDING_PALETTES.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    aria-label={`Switch to ${p.name} theme`}
                    onClick={() => setPalette(p)}
                    style={{ backgroundColor: p.accent }}
                    className={cn(
                      "size-5 rounded-full transition-transform hover:scale-110",
                      palette.id === p.id && "ring-2 ring-current ring-offset-2",
                    )}
                  />
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
