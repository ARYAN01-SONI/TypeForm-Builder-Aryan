"use client";

import { Play, Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { speakText, stopSpeaking } from "@/lib/voice/use-voice";
import { useLandingTheme } from "./landing-theme";

const CHAPTERS = [
  { id: "workspace", label: "01 · Admin Workspace", time: 0 },
  { id: "builder", label: "02 · Live AI Builder", time: 5 },
  { id: "voice", label: "03 · Voice & Paytm UPI", time: 10 },
  { id: "analytics", label: "04 · Insights & QR", time: 15 },
];

export function VideoShowcase() {
  const { mode, palette } = useLandingTheme();
  const isLight = mode === "light";
  const videoRef = useRef<HTMLVideoElement>(null);
  const [audioOn, setAudioOn] = useState(false);
  const [activeChapter, setActiveChapter] = useState(0);

  useEffect(() => {
    if (!audioOn) {
      stopSpeaking();
      return;
    }
    speakText(
      "Welcome to Formflow. Manage forms in your workspace, build with AI, collect voice answers and Paytm UPI payments, and track live analytics.",
    );
    return () => stopSpeaking();
  }, [audioOn]);

  const jumpTo = (idx: number, time: number) => {
    setActiveChapter(idx);
    if (videoRef.current) {
      videoRef.current.currentTime = time;
      void videoRef.current.play();
    }
  };

  return (
    <section
      id="video-demo"
      className={cn(
        "py-20 transition-colors duration-300 sm:py-28",
        isLight ? "bg-white text-[#191919]" : "bg-[#111115] text-white",
      )}
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <span
              style={{ color: palette.accent }}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-semibold",
                isLight ? "border-[#191919]/10 bg-[#FAF8F5]" : "border-white/15 bg-white/8",
              )}
            >
              <Play className="size-3 fill-current" /> 20s HD Product Walkthrough
            </span>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
              Watch Formflow in action
            </h2>
            <p
              className={cn(
                "mt-2 text-sm",
                isLight ? "text-[#191919]/65" : "text-white/65",
              )}
            >
              Jump to any chapter below to see the Workspace, AI Builder, Voice &amp; Paytm
              checkout, and Live Insights.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAudioOn((a) => !a)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-medium transition",
              audioOn
                ? "border-blue-500/40 bg-blue-500/15 text-blue-600 dark:text-sky-200"
                : isLight
                  ? "border-[#191919]/15 bg-[#FAF8F5] text-[#191919]/80 hover:bg-[#191919]/5"
                  : "border-white/15 bg-white/10 text-white/80 hover:bg-white/15",
            )}
          >
            {audioOn ? <Volume2 className="size-3.5" /> : <VolumeX className="size-3.5" />}
            {audioOn ? "Voiceover On" : "Play Voiceover"}
          </button>
        </div>

        {/* Interactive Chapter Selector */}
        <div className="mt-8 flex flex-wrap gap-2">
          {CHAPTERS.map((ch, idx) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => jumpTo(idx, ch.time)}
              style={
                activeChapter === idx
                  ? { backgroundColor: palette.accent, borderColor: palette.accent }
                  : undefined
              }
              className={cn(
                "rounded-full border px-4 py-1.5 text-xs font-semibold transition",
                activeChapter === idx
                  ? "text-white shadow-sm"
                  : isLight
                    ? "border-[#191919]/12 bg-[#FAF8F5] text-[#191919]/75 hover:bg-[#191919]/5"
                    : "border-white/12 bg-white/5 text-white/75 hover:bg-white/10",
              )}
            >
              {ch.label}
            </button>
          ))}
        </div>

        <div
          className={cn(
            "mt-5 overflow-hidden rounded-[2.25rem] border p-2 shadow-2xl sm:p-4",
            isLight
              ? "border-[#191919]/12 bg-[#FAF8F5]"
              : "border-white/15 bg-black/60 backdrop-blur-2xl",
          )}
        >
          <video
            ref={videoRef}
            src="/videos/formflow-demo.mp4"
            autoPlay
            loop
            muted
            playsInline
            controls
            onTimeUpdate={(e) => {
              const t = e.currentTarget.currentTime;
              const idx = t < 5 ? 0 : t < 10 ? 1 : t < 15 ? 2 : 3;
              if (idx !== activeChapter) setActiveChapter(idx);
            }}
            className="aspect-video w-full rounded-[1.75rem] bg-[#12141A] object-cover"
          />
        </div>
      </div>
    </section>
  );
}
