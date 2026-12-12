"use client";

import { useQuery } from "@tanstack/react-query";
import { Monitor, PencilRuler, Plus, Smartphone } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { EmptyState } from "@/components/common/empty-state";
import { Button } from "@/components/ui/button";
import { formQuery } from "@/lib/api/forms";
import { ApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";
import { useAddQuestion, useEditQuestion, useFlushOnLeave } from "../api";
import { useBuilderStore } from "../store";
import { Canvas } from "./canvas";
import { QuestionList } from "./question-list";
import { SettingsPanel } from "./settings-panel";

const AddQuestionDialog = dynamic(() => import("./add-question-dialog"));

/** The Create tab: question list · live canvas · settings, like Typeform's builder. */
export function Builder() {
  const { formId } = useParams<{ formId: string }>();
  const { data: form, error, refetch, isRefetching } = useQuery(formQuery(formId));
  const selectedId = useBuilderStore((s) => s.selectedId);
  const edit = useEditQuestion(formId);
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

  const { questions } = form;
  const index = Math.max(
    questions.findIndex((q) => q.id === selectedId),
    0,
  );
  const selected = questions[index];
  const openAdd = () => setAdding(true);

  return (
    <div className="flex min-h-0 flex-1 gap-2 bg-canvas p-2">
      <QuestionList
        formId={formId}
        questions={questions}
        selectedId={selected?.id}
        onAdd={openAdd}
      />
      <section aria-label="Preview" className="flex min-w-0 flex-1 flex-col gap-2">
        <DeviceToggle mobile={mobile} onChange={setMobile} />
        <div
          className={cn(
            "@container mx-auto min-h-0 w-full flex-1 overflow-y-auto rounded-lg border border-line bg-form-bg transition-[max-width] duration-300",
            mobile && "max-w-[375px]",
          )}
        >
          {selected ? (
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
              className="h-full justify-center"
            />
          )}
        </div>
      </section>
      {selected && (
        <SettingsPanel
          key={selected.id}
          question={selected}
          onEdit={(change) => edit(selected.id, change)}
        />
      )}
      {adding && (
        <AddQuestionDialog
          open
          onOpenChange={setAdding}
          onPick={(type) => add.mutate({ type, position: selected ? index + 1 : 0 })}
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
