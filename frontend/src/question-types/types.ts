import type { LucideIcon } from "lucide-react";
import type { FC } from "react";
import type { ZodType } from "zod";
import type { QuestionOut, QuestionSummary, QuestionType } from "@/types/api";

export type { QuestionType };

/** A question with its `properties` typed for one question type. */
export type Question<TProps = Record<string, unknown>> = Omit<QuestionOut, "properties"> & {
  properties: TProps;
};

export interface InputProps<TValue, TProps> {
  question: Question<TProps>;
  value: TValue | undefined;
  /** `submit: true` asks the flow to advance too (e.g. after picking a single choice). */
  onChange: (value: TValue | undefined, options?: { submit?: boolean }) => void;
  /** The respondent pressed OK / Enter. */
  onSubmit: () => void;
  /** `preview` renders the builder's read-only preview; `live` is the respondent's input. */
  mode: "preview" | "live";
  /** Validation message to show in place of the OK button. */
  error?: string;
}

export interface SettingsProps<TProps> {
  question: Question<TProps>;
  onChange: (properties: TProps) => void;
}

export interface SummaryProps {
  summary: QuestionSummary;
}

/** Everything the app knows about one question type (ADR-0005). */
export interface QuestionTypeDefinition<TValue, TProps> {
  type: QuestionType;
  label: string;
  icon: LucideIcon;
  /** Typeform colour-codes types; used behind the icon in the builder. */
  color: string;
  defaultProperties: TProps;
  Input: FC<InputProps<TValue, TProps>>;
  /** Client-side validation, mirroring the backend handler's rules. */
  schema: (question: Question<TProps>) => ZodType<TValue | undefined>;
  formatAnswer: (value: TValue, question: Question<TProps>) => string;
  /** Builder settings panel (Phase 2). */
  SettingsPanel?: FC<SettingsProps<TProps>>;
  /** Results summary card (Phase 4). */
  SummaryView?: FC<SummaryProps>;
}
