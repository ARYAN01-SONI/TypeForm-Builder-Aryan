"use client";

import { Globe } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useHydrated } from "@/lib/auth/auth-store";
import { LOCALES, useI18nStore } from "@/lib/i18n/i18n-store";
import { cn } from "@/lib/utils";

export function LanguageSwitcher({
  dark = false,
  compact = false,
  className,
}: {
  dark?: boolean;
  compact?: boolean;
  className?: string;
}) {
  const hydrated = useHydrated();
  const rawLocale = useI18nStore((s) => s.locale);
  const setLocale = useI18nStore((s) => s.setLocale);
  const locale = hydrated ? rawLocale : "en";
  const current = LOCALES.find((l) => l.code === locale) ?? LOCALES[0]!;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Select language"
          className={cn(
            "inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition",
            dark
              ? "border-white/15 bg-white/8 text-white/90 hover:bg-white/15"
              : "border-line bg-panel text-ink hover:bg-canvas",
            className,
          )}
        >
          <Globe className="size-3.5 opacity-70" />
          <span>{current.flag}</span>
          {!compact && <span className="hidden sm:inline">{current.native}</span>}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44 p-1">
        {LOCALES.map((loc) => (
          <DropdownMenuItem
            key={loc.code}
            onSelect={() => setLocale(loc.code)}
            className={cn(
              "flex items-center justify-between text-xs",
              loc.code === locale && "bg-canvas font-semibold",
            )}
          >
            <span className="flex items-center gap-2">
              <span>{loc.flag}</span>
              <span>{loc.native}</span>
            </span>
            <span className="text-[10px] text-ink-subtle uppercase">{loc.code}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
