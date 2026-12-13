"use client";

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Copy, Flag, GitBranch, MoreHorizontal, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { TypeBadge } from "@/components/common/type-badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { QuestionOut } from "@/types/api";
import { copyOf, useAddQuestion, useDeleteQuestion, useReorderQuestions } from "../api";
import { THANK_YOU, useBuilderStore } from "../store";

export function QuestionList({
  formId,
  questions,
  branching,
  selectedId,
  onAdd,
}: {
  formId: string;
  questions: QuestionOut[];
  /** Questions that have logic rules. */
  branching: Set<string>;
  selectedId: string | undefined;
  onAdd: () => void;
}) {
  const select = useBuilderStore((s) => s.select);
  const reorder = useReorderQuestions(formId);
  const add = useAddQuestion(formId);
  const remove = useDeleteQuestion(formId);
  const [deleting, setDeleting] = useState<QuestionOut | null>(null);
  const sensors = useSensors(
    // A short drag threshold keeps plain clicks selecting the question.
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (over) reorder(String(active.id), String(over.id));
  };

  const confirmDelete = () => {
    if (!deleting) return;
    if (deleting.id === selectedId) {
      const index = questions.findIndex((q) => q.id === deleting.id);
      select((questions[index + 1] ?? questions[index - 1])?.id ?? null);
    }
    remove.mutate(deleting);
    setDeleting(null);
  };

  return (
    <aside className="flex w-64 shrink-0 flex-col overflow-hidden rounded-lg border border-line bg-panel">
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-line pr-2 pl-4">
        <h2 className="text-sm font-semibold">Content</h2>
        <Button variant="secondary" size="sm" onClick={onAdd} className="h-7 px-2">
          <Plus /> Add
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        {questions.length === 0 && (
          <p className="px-2 py-3 text-sm text-ink-subtle">Your questions will show up here.</p>
        )}
        <DndContext
          id="question-list"
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={onDragEnd}
        >
          <SortableContext items={questions} strategy={verticalListSortingStrategy}>
            <ol className="flex flex-col gap-0.5">
              {questions.map((question, index) => (
                <QuestionItem
                  key={question.id}
                  question={question}
                  number={index + 1}
                  branching={branching.has(question.id)}
                  selected={question.id === selectedId}
                  onSelect={() => select(question.id)}
                  onDuplicate={() => add.mutate(copyOf(question, index + 1))}
                  onDelete={() => setDeleting(question)}
                />
              ))}
            </ol>
          </SortableContext>
        </DndContext>
      </div>

      <div className="shrink-0 border-t border-line p-2">
        <h3 className="px-2 pt-1 pb-1.5 text-xs font-semibold text-ink-subtle">Endings</h3>
        <button
          type="button"
          onClick={() => select(THANK_YOU)}
          aria-current={selectedId === THANK_YOU || undefined}
          className={cn(
            "flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-left text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-answer/40",
            selectedId === THANK_YOU ? "bg-canvas font-medium" : "hover:bg-canvas/70",
          )}
        >
          <span className="grid size-6 place-items-center rounded bg-line/60">
            <Flag className="size-3.5" aria-hidden />
          </span>
          <span className="flex-1 truncate">Thank you screen</span>
        </button>
      </div>

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete this question?"
        description="It disappears from the form. Answers already collected stay in your results."
        confirmLabel="Delete"
        destructive
        onConfirm={confirmDelete}
      />
    </aside>
  );
}

function QuestionItem({
  question,
  number,
  branching,
  selected,
  onSelect,
  onDuplicate,
  onDelete,
}: {
  question: QuestionOut;
  number: number;
  branching: boolean;
  selected: boolean;
  onSelect: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: question.id,
  });
  return (
    <li
      ref={setNodeRef}
      // Vertical list: ignore sideways movement while dragging.
      style={{ transform: CSS.Translate.toString(transform && { ...transform, x: 0 }), transition }}
      className={cn("group relative", isDragging && "z-10")}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        onClick={onSelect}
        aria-current={selected || undefined}
        className={cn(
          "flex w-full items-start gap-2.5 rounded-md py-2 pr-8 pl-2 text-left text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-answer/40",
          selected ? "bg-canvas font-medium" : "hover:bg-canvas/70",
          isDragging && "cursor-grabbing bg-panel shadow-lg ring-1 ring-line",
        )}
      >
        <TypeBadge type={question.type} number={number} />
        <span
          className={cn("line-clamp-2 pt-0.5 break-words", !question.title && "text-ink-subtle")}
        >
          {question.title || "Untitled question"}
        </span>
        {branching && (
          <GitBranch
            role="img"
            aria-label="Has logic"
            className="mt-1 ml-auto size-3.5 shrink-0 text-ink-muted"
          />
        )}
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`Actions for question ${number}`}
          className="absolute top-2 right-1.5 rounded p-0.5 text-ink-muted opacity-0 transition-opacity group-hover:opacity-100 hover:bg-line focus-visible:opacity-100 data-[state=open]:opacity-100"
        >
          <MoreHorizontal className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuItem onSelect={onDuplicate}>
            <Copy /> Duplicate
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem destructive onSelect={onDelete}>
            <Trash2 /> Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}
