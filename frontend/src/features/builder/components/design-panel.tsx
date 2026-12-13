"use client";

import { RotateCcw, TriangleAlert, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import {
  DEFAULT_THEME,
  FONTS,
  fullTheme,
  themeStyle,
  type FullTheme,
  type ThemeColor,
  type ThemeFont,
} from "@/lib/theme";
import { ProBadge } from "@/components/common/pro-badge";
import { PlansModal } from "@/features/billing/components/plans-modal";
import { useIsPro } from "@/lib/billing/subscription-store";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { SettingRow } from "@/question-types/shared/settings";
import type { Theme } from "@/types/api";
import { AA_CONTRAST, lowContrast } from "../contrast";
import { PRESETS } from "../presets";
import { Section } from "./settings-panel";

const COLORS: [ThemeColor, string][] = [
  ["background_color", "Background"],
  ["question_color", "Questions"],
  ["answer_color", "Answers"],
  ["button_color", "Buttons"],
  ["button_text_color", "Button text"],
];

/** Every key cleared: the form goes back to the default look. */
const RESET = Object.fromEntries(Object.keys(DEFAULT_THEME).map((key) => [key, null])) as Theme;

const sameTheme = (a: FullTheme, b: FullTheme) =>
  (Object.keys(a) as (keyof FullTheme)[]).every(
    (key) => a[key].toLowerCase() === b[key].toLowerCase(),
  );

/** Typeform's Design panel: a gallery of themes, then each colour and the font. */
export default function DesignPanel({
  theme,
  onChange,
  onClose,
}: {
  theme: Theme;
  onChange: (change: Theme) => void;
  onClose: () => void;
}) {
  const { isPro } = useIsPro();
  const [plansOpen, setPlansOpen] = useState(false);
  const current = fullTheme(theme);
  const guardedChange = (change: Theme) => {
    if (!isPro) {
      toast.info("Custom Themes & Brand Colors are Pro-only. Unlock via PhonePe / Paytm!");
      setPlansOpen(true);
      return;
    }
    onChange(change);
  };
  const warnings = lowContrast(current);
  const fontId = useId();
  const ref = useRef<HTMLElement>(null);
  // Focus moves into the panel on open, and back to where it was (the Design button) on close.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    return () => previous?.focus();
  }, []);
  return (
    <aside
      ref={ref}
      id="design-panel"
      tabIndex={-1}
      aria-label="Design"
      onKeyDown={(e) => e.key === "Escape" && !e.defaultPrevented && onClose()}
      className="flex w-72 shrink-0 flex-col overflow-hidden rounded-lg border border-line bg-panel outline-none"
    >
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-line pr-2 pl-4">
        <div className="flex items-center gap-2"><h2 className="text-sm font-semibold">Design</h2>{!isPro && <ProBadge />}</div>
        <Button variant="ghost" size="icon" aria-label="Close design" onClick={onClose}>
          <X />
        </Button>
      </div>
      <div className="flex-1 overflow-y-auto">
        <Section title="Themes">
          <ul className="grid grid-cols-2 gap-2">
            {PRESETS.map((preset) => (
              <li key={preset.name}>
                <PresetCard
                  {...preset}
                  selected={sameTheme(preset.theme, current)}
                  onSelect={() => guardedChange(preset.theme)}
                />
              </li>
            ))}
          </ul>
        </Section>
        <Section title="Customize">
          <div className="flex flex-col gap-2">
            {COLORS.map(([key, label]) => (
              <ColorField
                key={key}
                label={label}
                value={current[key]}
                onChange={(color) => onChange({ [key]: color })}
              />
            ))}
            <SettingRow label="Font" htmlFor={fontId}>
              <Select
                value={current.font}
                onValueChange={(font) => onChange({ font: font as ThemeFont })}
              >
                <SelectTrigger id={fontId} className="h-8 w-40" />
                <SelectContent>
                  {Object.entries(FONTS).map(([value, { label, family }]) => (
                    <SelectItem key={value} value={value} style={{ fontFamily: family }}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </SettingRow>
          </div>
          <div aria-live="polite">
            {warnings.length > 0 && (
              <div className="mt-3 flex gap-2 rounded-md bg-error-bg px-3 py-2 text-xs text-error">
                <TriangleAlert className="size-4 shrink-0" aria-hidden />
                <p>
                  Low contrast, some people may not be able to read:{" "}
                  {warnings
                    .map(({ label, ratio }) => `${label.toLowerCase()} (${ratio.toFixed(1)}:1)`)
                    .join(", ")}
                  . Aim for at least {AA_CONTRAST}:1.
                </p>
              </div>
            )}
          </div>
          <Button
            variant="secondary"
            size="sm"
            className="mt-4 w-full"
            onClick={() => guardedChange(RESET)}
          >
            <RotateCcw /> Reset to default
          </Button>
        </Section>
      </div>
      <PlansModal open={plansOpen} onClose={() => setPlansOpen(false)} />
    </aside>
  );
}

function PresetCard({
  name,
  theme,
  selected,
  onSelect,
}: {
  name: string;
  theme: FullTheme;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(
        "w-full rounded-lg border p-1 text-left transition-colors outline-none hover:border-ink-subtle focus-visible:ring-2 focus-visible:ring-answer/40",
        selected ? "border-ink ring-1 ring-ink" : "border-line",
      )}
    >
      {/* A tiny form: the same --form-* variables and font as the real one. */}
      <span
        aria-hidden
        style={themeStyle(theme)}
        className="flex h-16 flex-col justify-between rounded-md bg-form-bg p-2 text-question"
      >
        <span className="text-sm leading-none font-medium">Question</span>
        <span className="text-xs leading-none text-answer">Answer</span>
        <span className="self-start rounded-full bg-button px-2 py-0.5 text-[10px] leading-none font-semibold text-button-text">
          OK
        </span>
      </span>
      <span className="block px-1 pt-1 text-xs">{name}</span>
    </button>
  );
}

const HEX = /^#?[0-9a-f]{6}$/i;

/** A colour as a native picker plus a hex field; a valid hex applies as you type. */
function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (color: string) => void;
}) {
  const id = useId();
  const errorId = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const invalid = draft !== null && !HEX.test(draft);
  return (
    <div>
      <SettingRow label={label} htmlFor={id}>
        <div className="flex items-center gap-1.5">
          <input
            type="color"
            aria-label={`${label} colour picker`}
            value={value.toLowerCase()}
            onChange={(e) => onChange(e.target.value)}
            className="size-8 shrink-0 cursor-pointer rounded-md border border-line bg-panel p-0.5"
          />
          <Input
            id={id}
            value={draft ?? value}
            maxLength={7}
            spellCheck={false}
            aria-invalid={invalid}
            aria-describedby={invalid ? errorId : undefined}
            onChange={(e) => {
              const text = e.target.value.trim();
              setDraft(text);
              if (HEX.test(text)) onChange(`#${text.replace("#", "")}`.toLowerCase());
            }}
            onBlur={() => setDraft(null)}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            className={cn(
              "h-8 w-24 font-mono uppercase",
              invalid && "border-danger focus:border-danger",
            )}
          />
        </div>
      </SettingRow>
      {invalid && (
        <p id={errorId} className="mt-1 text-right text-xs text-danger">
          Enter a hex colour like #1a2b3c
        </p>
      )}
    </div>
  );
}
