"use client";

import { useQuery } from "@tanstack/react-query";
import { GitBranch, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useId, useRef, useState, type ReactNode } from "react";
import { EmptyState } from "@/components/common/empty-state";
import { ProLockBanner } from "@/components/common/pro-badge";
import { PlansModal } from "@/features/billing/components/plans-modal";
import { useIsPro } from "@/lib/billing/subscription-store";
import { toast } from "sonner";
import { TypeBadge } from "@/components/common/type-badge";
import { Button, buttonClass } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { formQuery } from "@/lib/api/forms";
import { CONDITIONS } from "@/lib/logic";
import type { LogicOp, LogicRule, QuestionOut } from "@/types/api";
import { useEditLogic, useFlushOnLeave } from "../api";
import { labelOrDefault } from "../questions";

const OP_LABELS: Record<LogicOp, string> = {
  is: "is",
  is_not: "is not",
  eq: "is equal to",
  neq: "is not equal to",
  lt: "is less than",
  lte: "is less than or equal to",
  gt: "is greater than",
  gte: "is greater than or equal to",
  always: "Always",
};
/** Radix Select values can't be empty or null. */
const END = "end";
const END_LABEL = "End (thank-you screen)";

/** The Workflow tab: per question, "if the answer … then jump to …" rules, autosaved. */
export function LogicEditor() {
  const { formId } = useParams<{ formId: string }>();
  const { data: form, error } = useQuery(formQuery(formId));
  const { isPro } = useIsPro();
  const [plansOpen, setPlansOpen] = useState(false);
  const editLogic = useEditLogic(formId);
  useFlushOnLeave();

  if (error) return <p className="m-auto text-sm text-ink-muted">{error.message}</p>;
  if (!form) {
    return (
      <div className="mx-auto mt-12 h-64 w-full max-w-3xl animate-pulse rounded-xl bg-panel" />
    );
  }

  const { questions, logic } = form;
  /** Replaces one question's rules, keeping the whole set in form order. */
  const setRules = (questionId: string, rules: LogicRule[]) => {
    if (!isPro) {
      toast.info("Conditional Branching Logic is a Pro feature. Upgrade via PhonePe / Paytm!");
      setPlansOpen(true);
      return;
    }
    editLogic(
      questions.flatMap((q) =>
        q.id === questionId ? rules : logic.filter((r) => r.question_id === q.id),
      ),
    );
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-10">
      {!isPro && (
        <ProLockBanner
          title="Conditional Branching Logic"
          description="Route respondents dynamically based on their answers. Upgrade to Pro to edit & save logic jumps."
          onUpgrade={() => setPlansOpen(true)}
        />
      )}
      <h1 className="text-2xl font-semibold tracking-tight">Logic</h1>
      <p className="mt-1 text-ink-muted">
        Send people to different questions based on their answers. A question&apos;s rules are
        checked in order and the first match decides; otherwise they go to the next question.
      </p>
      {questions.length === 0 ? (
        <EmptyState
          icon={GitBranch}
          title="No questions yet"
          description="Add questions to your form, then come back to connect them with logic."
          action={
            <Link href={`/forms/${formId}/create`} className={buttonClass()}>
              Add questions
            </Link>
          }
        />
      ) : (
        <ol className="mt-8 flex flex-col gap-3">
          {questions.map((question, index) => (
            <QuestionLogic
              key={question.id}
              question={question}
              number={index + 1}
              later={questions.slice(index + 1)}
              rules={logic.filter((r) => r.question_id === question.id)}
              onChange={(rules) => setRules(question.id, rules)}
            />
          ))}
        </ol>
      )}
      <PlansModal open={plansOpen} onClose={() => setPlansOpen(false)} />
    </div>
  );
}

function QuestionLogic({
  question,
  number,
  later,
  rules,
  onChange,
}: {
  question: QuestionOut;
  number: number;
  /** The questions after this one: the only possible targets (logic jumps forward). */
  later: QuestionOut[];
  rules: LogicRule[];
  onChange: (rules: LogicRule[]) => void;
}) {
  const titleId = useId();
  const addButton = useRef<HTMLButtonElement>(null);
  const add = () => {
    const op = CONDITIONS[question.type]?.[0] ?? "always";
    // Starts as a harmless jump to the next question, so a live form doesn't change yet.
    const target = later[0]?.id ?? null;
    const id = crypto.randomUUID(); // a React key; the server assigns its own ID
    const rule = { id, question_id: question.id, op, target_question_id: target };
    onChange([...rules, { ...rule, value: defaultValue(op, question) }]);
  };
  const name = (q: QuestionOut) => questionName(q, number + 1 + later.indexOf(q));

  return (
    <li aria-labelledby={titleId} className="rounded-xl border border-line bg-panel p-4">
      <div className="flex items-center gap-3">
        <TypeBadge type={question.type} number={number} />
        <h2 id={titleId} className="min-w-0 flex-1 truncate text-sm font-medium">
          {question.title || "Untitled question"}
        </h2>
        <Button ref={addButton} variant="secondary" size="sm" onClick={add}>
          <Plus /> Add rule
        </Button>
      </div>
      {rules.length > 0 && (
        <ol className="mt-3 flex flex-col gap-2">
          {rules.map((rule, i) => (
            <RuleRow
              key={rule.id}
              rule={rule}
              question={question}
              questionName={questionName(question, number)}
              later={later}
              targetName={name}
              onChange={(changed) => onChange(rules.map((r, j) => (j === i ? changed : r)))}
              unreachable={rules.slice(0, i).some((r) => r.op === "always")}
              onDelete={() => {
                onChange(rules.filter((_, j) => j !== i));
                // The delete button goes away with its rule; keep focus in this card.
                addButton.current?.focus();
              }}
            />
          ))}
          {/* After an unconditional jump there are no other cases. */}
          {rules.every((r) => r.op !== "always") && (
            <li className="px-3 pt-1 text-sm text-ink-muted">
              All other cases → go to{" "}
              <strong className="font-medium text-ink">
                {later[0] ? name(later[0]) : END_LABEL}
              </strong>
            </li>
          )}
        </ol>
      )}
    </li>
  );
}

function RuleRow({
  rule,
  question,
  questionName,
  later,
  targetName,
  unreachable,
  onChange,
  onDelete,
}: {
  rule: LogicRule;
  question: QuestionOut;
  questionName: string;
  later: QuestionOut[];
  targetName: (q: QuestionOut) => string;
  onChange: (rule: LogicRule) => void;
  /** An earlier rule always jumps, so this one is never checked. */
  unreachable: boolean;
  onDelete: () => void;
}) {
  const sentenceId = useId();
  const ops: LogicOp[] = [...(CONDITIONS[question.type] ?? []), "always"];
  const target = later.find((q) => q.id === rule.target_question_id);
  // One line: long question titles are cut short.
  const trigger = "h-9 w-auto min-w-0 bg-panel [&>span]:truncate";

  return (
    <li>
      <div role="group" aria-labelledby={sentenceId} className="rounded-lg bg-canvas p-3">
        <p id={sentenceId} className="text-sm">
          {rule.op === "always" ? (
            "Always"
          ) : (
            <>
              If <strong>{questionName}</strong> {opLabel(rule.op, question)}{" "}
              <strong>{valueLabel(rule, question)}</strong>
            </>
          )}{" "}
          → jump to <strong>{target ? targetName(target) : END_LABEL}</strong>
        </p>
        {unreachable && (
          <p className="mt-1 text-xs text-danger">
            Never reached: an earlier rule on this question always jumps.
          </p>
        )}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Select
            value={rule.op}
            onValueChange={(op) => onChange(withOp(rule, op as LogicOp, question))}
          >
            <SelectTrigger aria-label="Condition" className={trigger} />
            <SelectContent>
              {ops.map((op) => (
                <SelectItem key={op} value={op}>
                  {opLabel(op, question)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {rule.op !== "always" && (
            <ValueField
              rule={rule}
              question={question}
              onChange={(value) => onChange({ ...rule, value })}
            />
          )}
          <span aria-hidden className="text-ink-muted">
            → jump to
          </span>
          <Select
            value={rule.target_question_id ?? END}
            onValueChange={(id) =>
              onChange({ ...rule, target_question_id: id === END ? null : id })
            }
          >
            <SelectTrigger aria-label="Jump to" className={`${trigger} max-w-64`} />
            <SelectContent>
              {later.map((q) => (
                <SelectItem key={q.id} value={q.id}>
                  {targetName(q)}
                </SelectItem>
              ))}
              <SelectItem value={END}>{END_LABEL}</SelectItem>
            </SelectContent>
          </Select>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Delete rule"
            onClick={onDelete}
            className="ml-auto"
          >
            <Trash2 />
          </Button>
        </div>
      </div>
    </li>
  );
}

/** An option, Yes/No or a rating for those types; a number field for numbers. */
function ValueField({
  rule,
  question,
  onChange,
}: {
  rule: LogicRule;
  question: QuestionOut;
  onChange: (value: LogicRule["value"]) => void;
}) {
  if (question.type === "number") {
    return <NumberField value={rule.value as number} onChange={onChange} />;
  }
  const choices: [string, ReactNode][] =
    question.type === "yes_no"
      ? [
          ["true", "Yes"],
          ["false", "No"],
        ]
      : question.type === "rating"
        ? Array.from({ length: question.properties.steps as number }, (_, i) => [
            String(i + 1),
            i + 1,
          ])
        : question.options.map((o, i) => [o.id, labelOrDefault(o.label, i)]);
  const parse = (value: string) =>
    question.type === "yes_no"
      ? value === "true"
      : question.type === "rating"
        ? Number(value)
        : value;
  return (
    <Select value={String(rule.value)} onValueChange={(value) => onChange(parse(value))}>
      <SelectTrigger
        aria-label="Value"
        className="h-9 w-auto max-w-56 min-w-0 bg-panel [&>span]:truncate"
      />
      <SelectContent>
        {choices.map(([value, label]) => (
          <SelectItem key={value} value={value}>
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

/** Keeps what's typed; only a valid number is saved. */
function NumberField({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const [draft, setDraft] = useState(String(value));
  // A failed save rolls the rule back: show the restored value (set during render, not in an effect).
  const [shown, setShown] = useState(value);
  if (shown !== value) {
    setShown(value);
    if (Number(draft) !== value) setDraft(String(value));
  }
  return (
    <Input
      type="number"
      aria-label="Value"
      value={draft}
      aria-invalid={draft.trim() === "" || !Number.isFinite(Number(draft))}
      onChange={(e) => {
        setDraft(e.target.value);
        if (Number.isFinite(e.target.valueAsNumber)) onChange(e.target.valueAsNumber);
      }}
      className="h-9 w-28 bg-panel aria-invalid:border-danger"
    />
  );
}

/** Changes the condition, giving the rule a value that fits it. */
function withOp(rule: LogicRule, op: LogicOp, question: QuestionOut): LogicRule {
  const keep = op !== "always" && rule.op !== "always";
  return { ...rule, op, value: keep ? rule.value : defaultValue(op, question) };
}

function defaultValue(op: LogicOp, question: QuestionOut): LogicRule["value"] {
  if (op === "always") return null;
  if (question.type === "yes_no") return true;
  if (question.type === "rating") return 1;
  if (question.type === "number") return (question.properties.min as number | null) ?? 0;
  return question.options[0]?.id ?? null;
}

function opLabel(op: LogicOp, question: QuestionOut) {
  if (question.properties.allow_multiple === true && op !== "always") {
    return op === "is" ? "includes" : "doesn't include";
  }
  return OP_LABELS[op];
}

function valueLabel(rule: LogicRule, question: QuestionOut) {
  if (typeof rule.value === "boolean") return rule.value ? "Yes" : "No";
  const index = question.options.findIndex((o) => o.id === rule.value);
  return index >= 0 ? labelOrDefault(question.options[index]!.label, index) : String(rule.value);
}

const questionName = (q: QuestionOut, number: number) => {
  const title = q.title || "Untitled question";
  return `Q${number} ${title.length > 40 ? `${title.slice(0, 40)}…` : title}`;
};
