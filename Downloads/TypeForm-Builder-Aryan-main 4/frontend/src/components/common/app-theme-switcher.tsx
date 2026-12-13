"use client";

import { Palette } from "lucide-react";
import { useHydrated } from "@/lib/auth/auth-store";
import { APP_THEMES, useAppTheme } from "@/lib/app-theme-store";
import { cn } from "@/lib/utils";

export function AppThemeSwitcher({ compact = false }: { compact?: boolean }) {
  const hydrated = useHydrated();
  const { themeId, setThemeId } = useAppTheme();
  const activeId = hydrated ? themeId : "dark-purple";

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-1",
        activeId === "light" ? "border-[#E5E5E5] bg-white" : "border-white/15 bg-white/10",
      )}
      title="Switch app theme"
    >
      {!compact && <Palette className="mr-0.5 size-3 opacity-70" />}
      {APP_THEMES.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => setThemeId(item.id)}
          aria-label={`Switch to ${item.label} theme`}
          title={item.label}
          style={{ backgroundColor: item.swatch }}
          className={cn(
            "size-3.5 rounded-full border border-white/30 transition-transform hover:scale-110",
            activeId === item.id && "ring-2 ring-[#A855F7] ring-offset-1",
          )}
        />
      ))}
    </div>
  );
}
