"use client";

import { useQuery } from "@tanstack/react-query";
import { PencilRuler, Plus } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { EmptyState } from "@/components/common/empty-state";
import { Button } from "@/components/ui/button";
import { formQuery } from "@/lib/api/forms";
import { ApiError } from "@/lib/api/errors";
import { useAddQuestion, useEditQuestion, useFlushOnLeave } from "../api";
import { useBuilderStore } from "../store";
import { Canvas } from "./canvas";
import { QuestionList } from "./question-list";
import { SettingsPanel } from "./settings-panel";

const AddQuestionDialog = dynamic(() => import("./add-question-dialog"));

/** The Create tab: question list · live canvas · settings, like Typeform's builder. */
export function Builder() {
  const { formId } = useParams<{ formId: string }>();
  const { data: form, error } = useQuery(formQuery(formId));
  const selectedId = useBuilderStore((s) => s.selectedId);
  const edit = useEditQuestion(formId);
  const add = useAddQuestion(formId);
  const [adding, setAdding] = useState(false);
  useFlushOnLeave();

  if (error) {
    return (
      <EmptyState
        icon={PencilRuler}
        title={
          error instanceof ApiError && error.status === 404
            ? "Form not found"
            : "Couldn't load this form"
        }
        description={error.message}
        action={
          <Link href="/workspace" className="text-sm font-medium text-answer hover:underline">
            Back to your workspace
          </Link>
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
      <section
        aria-label="Preview"
        className="min-w-0 flex-1 overflow-y-auto rounded-lg border border-line bg-form-bg"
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
      </section>
      {selected && (
        <SettingsPanel question={selected} onEdit={(change) => edit(selected.id, change)} />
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

export function BuilderSkeleton() {
  return (
    <div className="flex min-h-0 flex-1 gap-2 bg-canvas p-2" aria-busy>
      <div className="w-64 animate-pulse rounded-lg border border-line bg-panel" />
      <div className="flex-1 animate-pulse rounded-lg border border-line bg-panel" />
      <div className="w-72 animate-pulse rounded-lg border border-line bg-panel" />
    </div>
  );
}
