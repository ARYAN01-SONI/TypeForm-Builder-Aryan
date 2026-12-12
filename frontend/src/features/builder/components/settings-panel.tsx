"use client";

import { GitBranch } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { SoonBadge } from "@/components/common/soon-badge";
import { TypeBadge } from "@/components/common/type-badge";
import { getCreatorParts } from "@/question-types/creator-registry";
import { getQuestionType } from "@/question-types/registry";
import { SwitchSetting } from "@/question-types/shared/settings";
import type { QuestionOut } from "@/types/api";
import type { QuestionEdit } from "../questions";

export function SettingsPanel({
  formId,
  question,
  ruleCount,
  onEdit,
}: {
  formId: string;
  question: QuestionOut;
  /** Logic rules that start at this question. */
  ruleCount: number;
  onEdit: (edit: QuestionEdit) => void;
}) {
  const { label } = getQuestionType(question.type);
  const { SettingsPanel: TypeSettings } = getCreatorParts(question.type);
  return (
    <aside className="w-72 shrink-0 overflow-y-auto rounded-lg border border-line bg-panel">
      <Section title="Question">
        <div className="flex items-center gap-2.5 rounded-md border border-line px-2.5 py-2 text-sm">
          <TypeBadge type={question.type} />
          {label}
        </div>
      </Section>
      <Section title="Settings">
        <SwitchSetting
          label="Required"
          checked={question.required}
          onChange={(required) => onEdit({ required })}
        />
        {TypeSettings && (
          <TypeSettings question={question} onChange={(properties) => onEdit({ properties })} />
        )}
      </Section>
      <Section title="Logic" icon={<GitBranch />}>
        <p className="text-sm text-ink-muted">
          {ruleCount === 0
            ? "Send people to different questions based on their answers."
            : `${ruleCount} logic ${ruleCount === 1 ? "rule" : "rules"} on this question.`}
        </p>
        <Link
          href={`/forms/${formId}/workflow`}
          className="mt-2 inline-block text-sm font-medium text-answer hover:underline"
        >
          Edit logic
        </Link>
      </Section>
    </aside>
  );
}

export function Section({
  title,
  icon,
  comingSoon = false,
  children,
}: {
  title: string;
  icon?: ReactNode;
  comingSoon?: boolean;
  children: ReactNode;
}) {
  return (
    <section className="border-b border-line px-4 py-4 last:border-b-0">
      <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold [&_svg]:size-4 [&_svg]:text-ink-muted">
        {icon}
        {title}
        {comingSoon && <SoonBadge />}
      </h3>
      {comingSoon ? <p className="text-sm text-ink-muted">{children}</p> : children}
    </section>
  );
}
