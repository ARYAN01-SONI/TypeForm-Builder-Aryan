"use client";

import { Crown, Heart, Star, ThumbsUp, Zap } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { SubmitRow } from "../shared/submit-row";
import { useHotkeys } from "../shared/use-hotkeys";
import type { InputProps } from "../types";
import type { RatingProperties, RatingShape } from "./schema";

const SHAPES: Record<RatingShape, typeof Star> = {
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
        className="flex max-w-full gap-0.5 sm:gap-2"
        onMouseLeave={() => setHovered(null)}
      >
        {Array.from({ length: steps }, (_, i) => i + 1).map((score) => (
          <button
            key={score}
            type="button"
            role="radio"
            aria-checked={value === score}
            aria-label={`${score} of ${steps}`}
            tabIndex={live ? 0 : -1}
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
      {error && <SubmitRow interactive={live} onSubmit={onSubmit} error={error} />}
    </div>
  );
}
