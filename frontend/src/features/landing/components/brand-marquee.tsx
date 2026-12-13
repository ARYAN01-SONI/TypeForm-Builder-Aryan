"use client";

import { motion } from "framer-motion";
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
    <motion.section
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.5 }}
      className={cn(
        "overflow-hidden border-y py-8 transition-colors duration-300",
        isLight ? "border-[#191919]/10 bg-white" : "border-white/10 bg-[#17101B]",
      )}
    >
      <p
        className={cn(
          "mb-5 text-center text-[11px] font-semibold tracking-[0.2em] uppercase",
          isLight ? "text-[#191919]/45" : "text-white/45",
        )}
      >
        Trusted by 150,000+ modern teams
      </p>
      <div className="relative overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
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
    </motion.section>
  );
}
