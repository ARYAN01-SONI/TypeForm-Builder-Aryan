"use client";

import { ChevronDown, ChevronUp, Trash2 } from "lucide-react";
import { useRef, useState, type KeyboardEvent } from "react";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { TypeBadge } from "@/components/common/type-badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { ResponseOut, ResultColumn } from "@/types/api";
import { formatAnswer, formatDate, questionNumbers } from "../format";

/** A side panel with every question and answer of one response; ↑/↓ or k/j step through the page. */
export function ResponseDrawer({
  response,
  questions,
  onClose,
  onPrev,
  onNext,
  onDelete,
  returnFocus,
}: {
  response: ResponseOut | undefined;
  questions: ResultColumn[];
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  onDelete: (responseId: string) => void;
  /** Called instead of Radix's default (focusing `body`, as there is no trigger). */
  returnFocus: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const numbers = questionNumbers(questions);
  const answers = new Map(response?.answers.map((a) => [a.question_id, a]));

  const onKeyDown = (event: KeyboardEvent) => {
    if (confirming || event.metaKey || event.ctrlKey || event.altKey) return;
    const step = { ArrowUp: onPrev, k: onPrev, ArrowDown: onNext, j: onNext }[event.key];
    // The focused answer list scrolls with the arrows; j/k still switch responses there.
    const inList = event.target instanceof HTMLOListElement && event.key.startsWith("Arrow");
    if (!step || inList) return;
    event.preventDefault();
    step();
  };

  return (
    <Dialog open={response !== undefined} onOpenChange={(open) => !open && onClose()}>
      {response && (
        <DialogContent
          ref={contentRef}
          onOpenAutoFocus={(event) => {
            // Start on Close rather than the first button, which would be a destructive one.
            event.preventDefault();
            contentRef.current?.querySelector<HTMLElement>('[aria-label="Close"]')?.focus();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            returnFocus();
          }}
          onKeyDown={onKeyDown}
          className="top-0 right-0 left-auto flex h-dvh w-full max-w-xl translate-x-0 translate-y-0 animate-slide-in flex-col rounded-none p-0"
        >
          <div className="flex items-center gap-2 border-b border-line py-5 pr-14 pl-6">
            <div className="min-w-0 flex-1">
              <DialogTitle>Response</DialogTitle>
              <DialogDescription>Submitted {formatDate(response.submitted_at)}</DialogDescription>
            </div>
            <Button
              variant="secondary"
              size="icon"
              aria-label="Previous response"
              disabled={!onPrev}
              onClick={onPrev}
            >
              <ChevronUp />
            </Button>
            <Button
              variant="secondary"
              size="icon"
              aria-label="Next response"
              disabled={!onNext}
              onClick={onNext}
            >
              <ChevronDown />
            </Button>
          </div>
          <ol
            tabIndex={0}
            aria-label="Answers"
            className="flex-1 space-y-6 overflow-y-auto px-6 py-6 outline-none focus-visible:ring-2 focus-visible:ring-answer/40 focus-visible:ring-inset"
          >
            {questions.map((q) => {
              const text = formatAnswer(q, answers.get(q.question_id));
              return (
                <li key={q.question_id} className="flex items-start gap-3">
                  <TypeBadge type={q.type} number={numbers.get(q.question_id)} />
                  <div className="min-w-0">
                    <p className="text-sm text-ink-muted">
                      {q.title}
                      {q.deleted && " (deleted)"}
                    </p>
                    <p
                      className={`mt-1 break-words whitespace-pre-wrap ${text ? "" : "text-ink-subtle"}`}
                    >
                      {text || "No answer"}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
          <div className="flex justify-end border-t border-line px-6 py-4">
            <Button variant="ghost" className="text-danger" onClick={() => setConfirming(true)}>
              <Trash2 /> Delete response
            </Button>
          </div>
          <ConfirmDialog
            open={confirming}
            onOpenChange={setConfirming}
            title="Delete this response?"
            description="It's removed from the results and the summary for good."
            confirmLabel="Delete"
            destructive
            onConfirm={() => {
              setConfirming(false);
              onDelete(response.id);
            }}
          />
        </DialogContent>
      )}
    </Dialog>
  );
}
