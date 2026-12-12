"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Download, Inbox } from "lucide-react";
import { useState } from "react";
import { EmptyState } from "@/components/common/empty-state";
import { TypeBadge } from "@/components/common/type-badge";
import { Button, buttonClass } from "@/components/ui/button";
import { api } from "@/lib/api/client";
import { PAGE_SIZE, responsesQuery, useDeleteResponse } from "../api";
import { formatAnswer, formatDate, questionNumbers } from "../format";
import { ResponseDrawer } from "./response-drawer";

const cell = "border-b border-line px-4 py-3";

/** Every response, newest first: one row each, one column per question. */
export function ResponsesTab({ formId }: { formId: string }) {
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<string | null>(null);
  const { data, error, refetch } = useQuery(responsesQuery(formId, page));
  const remove = useDeleteResponse(formId);

  if (error)
    return (
      <EmptyState
        icon={Inbox}
        title="Couldn't load the responses"
        description={error.message}
        action={
          <Button variant="secondary" onClick={() => refetch()}>
            Try again
          </Button>
        }
      />
    );
  if (!data) return <div className="h-96 animate-pulse rounded-xl bg-panel" aria-hidden />;

  const numbers = questionNumbers(data.questions);
  const first = (page - 1) * PAGE_SIZE + 1;
  const open = data.items.find((r) => r.id === openId);

  const onDelete = (responseId: string) => {
    setOpenId(null);
    if (data.items.length === 1 && page > 1) setPage(page - 1);
    remove.mutate(responseId);
  };

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-4">
        <p className="text-sm text-ink-muted">Select a response to see it in full.</p>
        <a
          href={api.url("/forms/{form_id}/responses/export.csv", { path: { form_id: formId } })}
          className={buttonClass({ variant: "secondary", size: "sm" })}
        >
          <Download /> Download CSV
        </a>
      </div>

      <div className="max-h-[calc(100dvh-15rem)] overflow-auto rounded-xl border border-line bg-panel">
        <table className="w-full border-separate border-spacing-0 text-left text-sm">
          <thead className="sticky top-0 z-20 bg-panel">
            <tr>
              <th className={`${cell} sticky left-0 z-10 border-r bg-panel font-medium`}>
                Submitted
              </th>
              {data.questions.map((q) => (
                <th key={q.question_id} className={`${cell} font-medium`}>
                  <div className="flex max-w-64 min-w-40 items-center gap-2" title={q.title}>
                    <TypeBadge type={q.type} number={numbers.get(q.question_id)} />
                    <span className="truncate">
                      {q.title}
                      {q.deleted && " (deleted)"}
                    </span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.items.map((response) => {
              const answers = new Map(response.answers.map((a) => [a.question_id, a]));
              return (
                <tr
                  key={response.id}
                  onClick={() => setOpenId(response.id)}
                  className="group cursor-pointer [&>td]:group-hover:bg-canvas"
                >
                  <td className={`${cell} sticky left-0 z-10 border-r bg-panel whitespace-nowrap`}>
                    {/* The row is clickable; this button makes it reachable by keyboard too. */}
                    <button
                      type="button"
                      className="rounded outline-none focus-visible:ring-2 focus-visible:ring-answer/40"
                    >
                      {formatDate(response.submitted_at)}
                    </button>
                  </td>
                  {data.questions.map((q) => {
                    const text = formatAnswer(q, answers.get(q.question_id));
                    return (
                      <td key={q.question_id} className={cell}>
                        <div className="max-w-64 truncate" title={text}>
                          {text}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-end gap-2 text-sm text-ink-muted">
        <span className="mr-2 tabular-nums">
          {first}–{first + data.items.length - 1} of {data.total}
        </span>
        <Button
          variant="secondary"
          size="icon"
          aria-label="Previous page"
          disabled={page === 1}
          onClick={() => setPage(page - 1)}
        >
          <ChevronLeft />
        </Button>
        <Button
          variant="secondary"
          size="icon"
          aria-label="Next page"
          disabled={page * PAGE_SIZE >= data.total}
          onClick={() => setPage(page + 1)}
        >
          <ChevronRight />
        </Button>
      </div>

      <ResponseDrawer
        response={open}
        questions={data.questions}
        onClose={() => setOpenId(null)}
        onDelete={onDelete}
      />
    </>
  );
}
