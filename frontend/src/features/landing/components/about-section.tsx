"use client";

import { motion } from "framer-motion";
import { Check, Code2, Edit3, Globe, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { useLandingTheme } from "./landing-theme";

interface AboutData {
  name: string;
  role: string;
  bio: string;
  location: string;
  github: string;
  linkedin: string;
}

const DEFAULT_ABOUT: AboutData = {
  name: "Anil Soni",
  role: "Full-Stack & AI Product Engineer",
  bio: "Built Formflow from the ground up as a high-converting conversational form & workflow platform — combining Next.js 16, React 19, Framer Motion, FastAPI, SQLite per-account isolation, Paytm/UPI checkout, Voice AI, QR sharing, and 7+ languages.",
  location: "India",
  github: "https://github.com",
  linkedin: "https://linkedin.com",
};

const STACK = [
  "Next.js 16 + Turbopack",
  "React 19 + TypeScript",
  "FastAPI + SQLAlchemy",
  "SQLite Multi-Account DB",
  "Framer Motion",
  "Paytm / UPI Checkout",
  "Voice AI + 7 Languages",
];

function GitHubMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-3.5 fill-current" aria-hidden>
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56v-2.02c-3.2.7-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11.04 11.04 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.39-5.26 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
    </svg>
  );
}

function LinkedInMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-3.5 fill-current" aria-hidden>
      <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3V9zm7 0h3.8v1.7h.05c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.78 2.65 4.78 6.1V21h-4v-5.5c0-1.31-.02-3-1.83-3-1.83 0-2.11 1.43-2.11 2.9V21h-4V9z" />
    </svg>
  );
}

export function AboutSection() {
  const { mode, palette } = useLandingTheme();
  const isLight = mode === "light";

  const [about, setAbout] = useState<AboutData>(DEFAULT_ABOUT);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("formflow-about-creator");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is client-only
      if (saved) setAbout(JSON.parse(saved) as AboutData);
    } catch {
      // ignore storage errors
    }
  }, []);

  const saveAbout = () => {
    try {
      localStorage.setItem("formflow-about-creator", JSON.stringify(about));
    } catch {
      // ignore
    }
    setEditing(false);
  };

  return (
    <section
      id="about"
      className={cn(
        "py-20 transition-colors duration-300 sm:py-24",
        isLight ? "bg-white text-[#191919]" : "bg-[#0B0B11] text-white",
      )}
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className={cn(
            "relative overflow-hidden rounded-[2.5rem] border p-8 backdrop-blur-xl sm:p-12",
            isLight ? "border-[#191919]/10 bg-[#FAF8F5] shadow-sm" : "border-white/12 bg-white/5",
          )}
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <span
              style={{ color: palette.accent }}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-semibold",
                isLight ? "border-[#191919]/10 bg-white" : "border-white/12 bg-white/8",
              )}
            >
              <Code2 className="size-3.5" /> About the Creator
            </span>
            <button
              type="button"
              onClick={() => (editing ? saveAbout() : setEditing(true))}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition",
                editing
                  ? "border-emerald-600 bg-emerald-600 text-white"
                  : isLight
                    ? "border-[#191919]/15 bg-white text-[#191919] hover:bg-[#191919]/5"
                    : "border-white/15 bg-white/10 text-white hover:bg-white/15",
              )}
            >
              {editing ? <Check className="size-3.5" /> : <Edit3 className="size-3.5" />}
              {editing ? "Save About" : "Edit About"}
            </button>
          </div>

          {editing ? (
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold opacity-70">Creator Name</label>
                <input
                  value={about.name}
                  onChange={(e) => setAbout({ ...about, name: e.target.value })}
                  className={cn(
                    "mt-1 h-10 w-full rounded-xl border px-3 text-sm outline-none",
                    isLight
                      ? "border-[#191919]/15 bg-white text-[#191919]"
                      : "border-white/15 bg-black/40 text-white",
                  )}
                />
              </div>
              <div>
                <label className="text-xs font-semibold opacity-70">Role / Title</label>
                <input
                  value={about.role}
                  onChange={(e) => setAbout({ ...about, role: e.target.value })}
                  className={cn(
                    "mt-1 h-10 w-full rounded-xl border px-3 text-sm outline-none",
                    isLight
                      ? "border-[#191919]/15 bg-white text-[#191919]"
                      : "border-white/15 bg-black/40 text-white",
                  )}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold opacity-70">About / Bio</label>
                <textarea
                  rows={3}
                  value={about.bio}
                  onChange={(e) => setAbout({ ...about, bio: e.target.value })}
                  className={cn(
                    "mt-1 w-full rounded-xl border p-3 text-sm outline-none",
                    isLight
                      ? "border-[#191919]/15 bg-white text-[#191919]"
                      : "border-white/15 bg-black/40 text-white",
                  )}
                />
              </div>
              <div>
                <label className="text-xs font-semibold opacity-70">GitHub URL</label>
                <input
                  value={about.github}
                  onChange={(e) => setAbout({ ...about, github: e.target.value })}
                  className={cn(
                    "mt-1 h-10 w-full rounded-xl border px-3 text-sm outline-none",
                    isLight
                      ? "border-[#191919]/15 bg-white text-[#191919]"
                      : "border-white/15 bg-black/40 text-white",
                  )}
                />
              </div>
              <div>
                <label className="text-xs font-semibold opacity-70">LinkedIn URL</label>
                <input
                  value={about.linkedin}
                  onChange={(e) => setAbout({ ...about, linkedin: e.target.value })}
                  className={cn(
                    "mt-1 h-10 w-full rounded-xl border px-3 text-sm outline-none",
                    isLight
                      ? "border-[#191919]/15 bg-white text-[#191919]"
                      : "border-white/15 bg-black/40 text-white",
                  )}
                />
              </div>
            </div>
          ) : (
            <div className="mt-6 grid items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <div className="flex items-center gap-4">
                  <div
                    style={{ backgroundColor: palette.accent }}
                    className="grid size-16 shrink-0 place-items-center rounded-2xl text-2xl font-bold text-white shadow-md"
                  >
                    {about.name
                      .split(" ")
                      .map((p) => p[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>
                  <div>
                    <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                      {about.name}
                    </h2>
                    <p style={{ color: palette.accent }} className="text-sm font-semibold">
                      {about.role}
                    </p>
                  </div>
                </div>
                <p
                  className={cn(
                    "mt-4 text-sm leading-relaxed sm:text-base",
                    isLight ? "text-[#191919]/75" : "text-white/75",
                  )}
                >
                  {about.bio}
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <a
                    href={about.github}
                    target="_blank"
                    rel="noreferrer"
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold transition",
                      isLight
                        ? "border-[#191919]/15 bg-white hover:bg-[#191919]/5"
                        : "border-white/15 bg-white/8 hover:bg-white/15",
                    )}
                  >
                    <GitHubMark /> GitHub
                  </a>
                  <a
                    href={about.linkedin}
                    target="_blank"
                    rel="noreferrer"
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold transition",
                      isLight
                        ? "border-[#191919]/15 bg-white hover:bg-[#191919]/5"
                        : "border-white/15 bg-white/8 hover:bg-white/15",
                    )}
                  >
                    <LinkedInMark /> LinkedIn
                  </a>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 text-xs",
                      isLight ? "text-[#191919]/60" : "text-white/60",
                    )}
                  >
                    <Globe className="size-3.5" /> {about.location}
                  </span>
                </div>
              </div>

              <div
                className={cn(
                  "rounded-3xl border p-6 lg:col-span-5",
                  isLight ? "border-[#191919]/10 bg-white" : "border-white/12 bg-black/35",
                )}
              >
                <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wider uppercase opacity-65">
                  <Sparkles className="size-3.5" /> Tech Stack &amp; Highlights
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {STACK.map((tech) => (
                    <span
                      key={tech}
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs font-medium",
                        isLight
                          ? "border-[#191919]/10 bg-[#FAF8F5] text-[#191919]/80"
                          : "border-white/12 bg-white/8 text-white/85",
                      )}
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </section>
  );
}
