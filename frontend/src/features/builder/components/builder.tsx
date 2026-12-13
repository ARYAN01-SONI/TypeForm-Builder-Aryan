"use client";

import { useQuery } from "@tanstack/react-query";
import { Monitor, PencilRuler, Plus, Smartphone } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { CursorGlow, GlassAmbientOrbs } from "@/components/common/cursor-glow";
import { EmptyState } from "@/components/common/empty-state";
import { Button } from "@/components/ui/button";
import { formQuery } from "@/lib/api/forms";
import { ApiError } from "@/lib/api/errors";
import { themeStyle } from "@/lib/theme";
import { cn } from "@/lib/utils";
import type { ThankYouScreenText } from "@/types/api";
import { useAddQuestion, useEditForm, useEditQuestion, useFlushOnLeave } from "../api";
import { THANK_YOU, useBuilderStore } from "../store";
import { Canvas } from "./canvas";
import { QuestionList } from "./question-list";
import { SettingsPanel } from "./settings-panel";
import { ThankYouCanvas, ThankYouSettings } from "./thank-you";

const AddQuestionDialog = dynamic(() => import("./add-question-dialog"));
const DesignPanel = dynamic(() => import("./design-panel"));

/** The Create tab: question list · live canvas · settings, like Typeform's builder. */
export function Builder() {
  const { formId } = useParams<{ formId: string }>();
  const { data: form, error, refetch, isRefetching } = useQuery(formQuery(formId));
  const selectedId = useBuilderStore((s) => s.selectedId);
  const designOpen = useBuilderStore((s) => s.designOpen);
  const setDesignOpen = useBuilderStore((s) => s.setDesignOpen);
  const edit = useEditQuestion(formId);
  const editForm = useEditForm(formId);
  const add = useAddQuestion(formId);
  const [adding, setAdding] = useState(false);
  const [mobile, setMobile] = useState(false);
  useFlushOnLeave();

  if (error) {
    const missing = error instanceof ApiError && error.status === 404;
    return (
      <EmptyState
        icon={PencilRuler}
        title={missing ? "Form not found" : "Couldn't load this form"}
        description={error.message}
        action={
          <div className="flex items-center gap-4">
            {!missing && (
              <Button onClick={() => refetch()} disabled={isRefetching}>
                Retry
              </Button>
            )}
            <Link href="/workspace" className="text-sm font-medium text-answer hover:underline">
              Back to your workspace
            </Link>
          </div>
        }
        className="m-auto"
      />
    );
  }
  if (!form) return <BuilderSkeleton />;

  const { questions, theme, settings, logic } = form;
  const thankYou = selectedId === THANK_YOU;
  const index = thankYou
    ? questions.length - 1
    : Math.max(
        questions.findIndex((q) => q.id === selectedId),
        0,
      );
  const selected = thankYou ? undefined : questions[index];
  const openAdd = () => setAdding(true);
  const editThankYou = (thank_you_screen: ThankYouScreenText) =>
    editForm({ settings: { thank_you_screen } });

  return (
    <div className="relative flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto bg-canvas p-2 lg:flex-row lg:overflow-hidden">
      <CursorGlow color="rgba(4, 69, 175, 0.08)" size={400} showRing={false} />
      <QuestionList
        formId={formId}
        questions={questions}
        branching={new Set(logic.map((r) => r.question_id))}
        selectedId={thankYou ? THANK_YOU : selected?.id}
        onAdd={openAdd}
      />
      <section aria-label="Preview" className="relative z-10 flex min-w-0 flex-1 flex-col gap-2">
        <DeviceToggle mobile={mobile} onChange={setMobile} />
        <div
          style={themeStyle(theme)}
          className={cn(
            "@container relative mx-auto min-h-0 w-full flex-1 overflow-y-auto rounded-2xl border border-line bg-form-bg text-question shadow-sm transition-[max-width] duration-300",
            mobile && "max-w-[375px]",
          )}
        >
          {theme.background_color && theme.background_color.toLowerCase() !== "#ffffff" && <GlassAmbientOrbs />}
          {thankYou ? (
            <ThankYouCanvas screen={settings.thank_you_screen} onEdit={editThankYou} />
          ) : selected ? (
            <Canvas
              key={selected.id}
              question={selected}
              number={index + 1}
              onEdit={(change) => edit(selected.id, change)}
            />
          ) : (
            <EmptyState
              icon={PencilRuler}
              title="Let's build your form"
              description="Add your first question. You'll see it here exactly as respondents will."
              action={
                <Button onClick={openAdd}>
                  <Plus /> Add your first question
                </Button>
              }
              className="h-full justify-center bg-panel text-ink"
            />
          )}
        </div>
      </section>
      {designOpen ? (
        <DesignPanel
          theme={theme}
          onChange={(change) => editForm({ theme: change })}
          onClose={() => setDesignOpen(false)}
        />
      ) : thankYou ? (
        <ThankYouSettings screen={settings.thank_you_screen} onEdit={editThankYou} />
      ) : (
        selected && (
          <SettingsPanel
            key={selected.id}
            formId={formId}
            question={selected}
            ruleCount={logic.filter((r) => r.question_id === selected.id).length}
            onEdit={(change) => edit(selected.id, change)}
          />
        )
      )}
      {adding && (
        <AddQuestionDialog
          open
          onOpenChange={setAdding}
          onPick={(type) => add.mutate({ type, position: Math.min(index + 1, questions.length) })}
        />
      )}
    </div>
  );
}

/** Preview the question at desktop width or at a phone's (375 px). */
function DeviceToggle({
  mobile,
  onChange,
}: {
  mobile: boolean;
  onChange: (mobile: boolean) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Preview device"
      className="flex self-center rounded-md border border-line bg-panel p-0.5"
    >
      {[
        { value: false, label: "Desktop", Icon: Monitor },
        { value: true, label: "Mobile", Icon: Smartphone },
      ].map(({ value, label, Icon }) => (
        <button
          key={label}
          type="button"
          aria-label={`${label} preview`}
          aria-pressed={mobile === value}
          onClick={() => onChange(value)}
          className={cn(
            "grid size-7 place-items-center rounded text-ink-muted transition-colors hover:text-ink",
            mobile === value && "bg-canvas text-ink",
          )}
        >
          <Icon className="size-4" />
        </button>
      ))}
    </div>
  );
}

export function BuilderSkeleton() {
  return (
    <div className="flex min-h-0 flex-1 gap-2 bg-canvas p-2" aria-busy>
      <div className="w-64 animate-pulse rounded-lg border border-line bg-panel" />
      <div className="flex-1 animate-pulse rounded-lg border border-line bg-panel" />
      <div className="w-72 animate-pulse rounded-lg border border-line bg-panel" />
    </div>
  );
}
