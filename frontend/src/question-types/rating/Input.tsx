"use client";

import { Crown, Heart, Star, ThumbsUp, Zap } from "lucide-react";
import { useId, useState, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";
import { SubmitRow } from "../shared/submit-row";
import { useHotkeys } from "../shared/use-hotkeys";
import type { InputProps } from "../types";
import type { RatingProperties, RatingShape } from "./schema";

export const SHAPES: Record<RatingShape, typeof Star> = {
  star: Star,
  heart: Heart,
  thumb: ThumbsUp,
  crown: Crown,
  lightning: Zap,
};

export function RatingInput({
  question,
  value,
  onChange,
  onSubmit,
  mode,
  error,
}: InputProps<number, RatingProperties>) {
  const live = mode === "live";
  const { steps, shape } = question.properties;
  const Icon = SHAPES[shape];
  const [hovered, setHovered] = useState<number | null>(null);
  const filled = hovered ?? value ?? 0;
  const pick = (score: number) => onChange(score, { submit: true });
  const errorId = useId();

  // Roving tabindex: one tab stop for the group; ←/→ move focus between scores.
  // (↑/↓ stay free for the respondent flow's previous/next question.)
  const onArrow = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const radios = [...event.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]')];
    const index = radios.indexOf(document.activeElement as HTMLElement);
    radios[Math.min(Math.max(index + step, 0), radios.length - 1)]?.focus();
  };

  // 1–9 pick a score; 0 means 10.
  useHotkeys(live, (event) => {
    const score = /^\d$/.test(event.key) ? Number(event.key) || 10 : NaN;
    if (score >= 1 && score <= steps) pick(score);
    else if (event.key === "Enter") onSubmit();
    else return false;
    return true;
  });

  return (
    <div>
      <div
        role="radiogroup"
        aria-label={question.title}
        aria-describedby={error ? errorId : undefined}
        className="flex max-w-full gap-0.5 sm:gap-2"
        onKeyDown={live ? onArrow : undefined}
        onMouseLeave={() => setHovered(null)}
      >
        {Array.from({ length: steps }, (_, i) => i + 1).map((score) => (
          <button
            key={score}
            type="button"
            role="radio"
            aria-checked={value === score}
            aria-label={`${score} of ${steps}`}
            tabIndex={live && score === (value ?? 1) ? 0 : -1}
            onClick={live ? () => pick(score) : undefined}
            onMouseEnter={live ? () => setHovered(score) : undefined}
            className={cn(
              "flex min-w-0 flex-1 flex-col items-center gap-1.5 rounded-md py-1 text-answer outline-none focus-visible:ring-2 focus-visible:ring-answer/40 sm:flex-none sm:px-1",
              !live && "cursor-default",
            )}
          >
            <Icon
              strokeWidth={1.25}
              className={cn(
                "size-8 transition-[fill,transform] sm:size-11",
                score <= filled ? "fill-answer" : "fill-transparent",
                value === score && "animate-blink",
              )}
            />
            <span className="text-sm font-medium">{score}</span>
          </button>
        ))}
      </div>
      {error && (
        <SubmitRow interactive={live} onSubmit={onSubmit} error={error} errorId={errorId} />
      )}
    </div>
  );
}
