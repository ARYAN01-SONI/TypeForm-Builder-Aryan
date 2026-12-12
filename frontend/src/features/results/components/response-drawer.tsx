"use client";

import { Trash2 } from "lucide-react";
import { useState } from "react";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { TypeBadge } from "@/components/common/type-badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { ResponseOut, ResultColumn } from "@/types/api";
import { formatAnswer, formatDate, questionNumbers } from "../format";

/** A side panel with every question and answer of one response. */
export function ResponseDrawer({
  response,
  questions,
  onClose,
  onDelete,
}: {
  response: ResponseOut | undefined;
  questions: ResultColumn[];
  onClose: () => void;
  onDelete: (responseId: string) => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const numbers = questionNumbers(questions);
  const answers = new Map(response?.answers.map((a) => [a.question_id, a]));

  return (
    <Dialog open={response !== undefined} onOpenChange={(open) => !open && onClose()}>
      {response && (
        <DialogContent className="top-0 right-0 left-auto flex h-dvh w-full max-w-xl translate-x-0 translate-y-0 animate-slide-in flex-col rounded-none p-0">
          <div className="border-b border-line px-6 py-5">
            <DialogTitle>Response</DialogTitle>
            <DialogDescription>Submitted {formatDate(response.submitted_at)}</DialogDescription>
          </div>
          <ol className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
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
