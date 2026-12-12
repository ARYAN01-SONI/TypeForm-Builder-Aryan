import type { LucideIcon } from "lucide-react";
import type { FC } from "react";
import type { ZodType } from "zod";
import type { OptionOut, QuestionOut, QuestionSummary, QuestionType } from "@/types/api";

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
  /** Only the changed keys; the backend merges them into the stored properties. */
  onChange: (properties: Partial<TProps>) => void;
}

export interface EditorProps<TProps> {
  question: Question<TProps>;
  /** Applied to the latest options, so quick successive edits never build on a stale list. */
  onOptionsChange: (update: (options: OptionOut[]) => OptionOut[]) => void;
}

/** What `formatAnswer` reads: a full question, or a results column with the picked options. */
export interface AnswerContext<TProps> {
  properties: TProps;
  options: Pick<OptionOut, "id" | "label">[];
}

export interface SummaryProps<TSummary extends QuestionSummary> {
  summary: TSummary;
  /** Switches the results page to the Responses tab. */
  onShowResponses: () => void;
}

/** What every screen needs to know about one question type (ADR-0005). */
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
  formatAnswer: (value: TValue, question: AnswerContext<TProps>) => string;
}

/** Creator-only parts of a type (builder, results), kept out of the public form's bundle. */
export interface CreatorParts<TProps, TSummary extends QuestionSummary = QuestionSummary> {
  /** Type-specific settings in the builder's right panel; null when the type has none. */
  SettingsPanel: FC<SettingsProps<TProps>> | null;
  /** Edits the answer area on the builder canvas (choice options); otherwise `Input` previews it. */
  Editor?: FC<EditorProps<TProps>>;
  /** The chart or list inside the question's card on the Results summary tab. */
  SummaryView: FC<SummaryProps<TSummary>>;
}
