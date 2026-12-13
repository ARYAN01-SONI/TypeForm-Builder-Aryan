"use client";

import { cn } from "@/lib/utils";
import { useLandingTheme } from "./landing-theme";

const BRANDS = [
  "Linear",
  "Vercel",
  "Notion",
  "Stripe",
  "Figma",
  "Raycast",
  "Supabase",
  "Loom",
  "Framer",
  "Retool",
];

export function BrandMarquee() {
  const { mode } = useLandingTheme();
  const isLight = mode === "light";

  return (
    <section
      className={cn(
        "overflow-hidden border-y py-8 transition-colors duration-300",
        isLight ? "border-[#191919]/10 bg-white" : "border-white/10 bg-[#0B0B11]",
      )}
    >
      <div className="mx-auto max-w-6xl px-4 text-center">
        <p
          className={cn(
            "text-xs font-semibold tracking-[0.2em] uppercase",
            isLight ? "text-[#191919]/50" : "text-white/45",
          )}
        >
          Inspired by the teams building modern software
        </p>
      </div>
      <div className="relative mt-5 overflow-hidden">
        <div className="animate-marquee items-center gap-12 px-6">
          {[...BRANDS, ...BRANDS].map((brand, idx) => (
            <span
              key={`${brand}-${idx}`}
              className={cn(
                "rounded-full border px-5 py-1.5 text-base font-semibold tracking-tight transition",
                isLight
                  ? "border-[#191919]/10 bg-[#FAF8F5] text-[#191919]/70 hover:border-[#191919]/25 hover:text-[#191919]"
                  : "border-white/8 bg-white/4 text-white/55 hover:border-white/25 hover:text-white",
              )}
            >
              {brand}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
