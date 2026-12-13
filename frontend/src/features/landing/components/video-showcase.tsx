"use client";

import { Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLandingTheme } from "./landing-theme";

/** "How it's designed": the UI/UX walkthrough also embedded in the README. */
export function VideoShowcase() {
  const { mode, palette } = useLandingTheme();
  const isLight = mode === "light";

  return (
    <section
      id="video-demo"
      className={cn(
        "py-20 transition-colors duration-300 sm:py-28",
        isLight ? "bg-white text-[#191919]" : "bg-[#111115] text-white",
      )}
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <span
            style={{ color: palette.accent }}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-semibold",
              isLight ? "border-[#191919]/10 bg-[#FAF8F5]" : "border-white/15 bg-white/8",
            )}
          >
            <Play className="size-3 fill-current" /> 2 min · with narration
          </span>
          <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
            How it&apos;s designed
          </h2>
          <p className={cn("mt-2 text-sm", isLight ? "text-[#191919]/65" : "text-white/65")}>
            The UI/UX thinking behind Formflow: calm, one-thing-at-a-time screens, lightweight
            components, and honest feedback.
          </p>
        </div>

        <div
          className={cn(
            "mt-8 overflow-hidden rounded-[2.25rem] border p-2 shadow-2xl sm:p-4",
            isLight
              ? "border-[#191919]/12 bg-[#FAF8F5]"
              : "border-white/15 bg-black/60 backdrop-blur-2xl",
          )}
        >
          <video
            src="/videos/formflow-design.mp4"
            poster="/videos/formflow-design-poster.jpg"
            controls
            playsInline
            preload="metadata"
            className="aspect-video w-full rounded-[1.75rem] bg-[#12141A] object-cover"
          />
        </div>
      </div>
    </section>
  );
}
