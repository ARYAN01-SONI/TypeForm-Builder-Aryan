"use client";

import { useQuery } from "@tanstack/react-query";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Download,
  Inbox,
} from "lucide-react";
import { useRef, useState } from "react";
import { EmptyState } from "@/components/common/empty-state";
import { TypeBadge } from "@/components/common/type-badge";
import { Button, buttonClass } from "@/components/ui/button";
import { api } from "@/lib/api/client";
import { ProBadge } from "@/components/common/pro-badge";
import { PlansModal } from "@/features/billing/components/plans-modal";
import { useIsPro } from "@/lib/billing/subscription-store";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { PAGE_SIZE, responsesQuery, useDeleteResponse } from "../api";
import { formatAnswer, formatDate, questionNumbers } from "../format";
import { ResponseDrawer } from "./response-drawer";

const cell = "border-b border-line px-4 py-3";

/** Every response, newest first: one row each, one column per question. */
export function ResponsesTab({ formId }: { formId: string }) {
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<string | null>(null);
  const { isPro } = useIsPro();
  const [plansOpen, setPlansOpen] = useState(false);
  const { data, error, refetch, isPlaceholderData } = useQuery(responsesQuery(formId, page));
  const remove = useDeleteResponse(formId);
  const tableRef = useRef<HTMLDivElement>(null);
  // The row to focus when the drawer closes: the one it showed, or its neighbour after a delete.
  const returnTo = useRef<string | null>(null);

  if (error && !data)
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
  // From the data, not `page`, so the range changes together with the rows.
  const first = (data.page - 1) * PAGE_SIZE + 1;
  const lastPage = Math.max(1, Math.ceil(data.total / PAGE_SIZE));
  const index = data.items.findIndex((r) => r.id === openId);
  const prev = index > 0 ? data.items[index - 1] : undefined;
  const next = index >= 0 ? data.items[index + 1] : undefined;

  const goTo = (target: number) => {
    setPage(target);
    tableRef.current?.scrollTo({ top: 0 });
  };
  const show = (id: string) => {
    returnTo.current = id;
    setOpenId(id);
  };
  const onDelete = (responseId: string) => {
    returnTo.current = (next ?? prev)?.id ?? null;
    setOpenId(null);
    if (data.items.length === 1 && page > 1) goTo(page - 1);
    remove.mutate(responseId);
  };
  const focusRow = () =>
    tableRef.current
      ?.querySelector<HTMLElement>(`[data-response-id="${returnTo.current}"]`)
      ?.focus();

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-4">
        <p className="text-sm text-ink-muted">Select a response to see it in full.</p>
        {isPro ? (
          <a
            href={api.url("/forms/{form_id}/responses/export.csv", { path: { form_id: formId } })}
            className={buttonClass({ variant: "secondary", size: "sm" })}
          >
            <Download /> Download CSV
          </a>
        ) : (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              toast.info("CSV Export is a Pro feature. Upgrade via PhonePe / Paytm!");
              setPlansOpen(true);
            }}
            className="gap-1.5"
          >
            <Download /> Download CSV <ProBadge />
          </Button>
        )}
      </div>

      <div
        ref={tableRef}
        aria-busy={isPlaceholderData}
        className={cn(
          "max-h-[calc(100dvh-15rem)] overflow-auto rounded-xl border border-line bg-panel transition-opacity",
          isPlaceholderData && "opacity-60",
        )}
      >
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
              const cells = data.questions.map((q) => formatAnswer(q, answers.get(q.question_id)));
              const date = formatDate(response.submitted_at);
              return (
                <tr
                  key={response.id}
                  onClick={() => show(response.id)}
                  className="group cursor-pointer [&>td]:group-hover:bg-canvas"
                >
                  <td className={`${cell} sticky left-0 z-10 border-r bg-panel whitespace-nowrap`}>
                    {/* The row is clickable; this button makes it reachable by keyboard too. */}
                    <button
                      type="button"
                      data-response-id={response.id}
                      aria-label={`Response from ${date}: ${cells.find(Boolean) ?? "no answers"}`}
                      className="rounded outline-none focus-visible:ring-2 focus-visible:ring-answer/40"
                    >
                      {date}
                    </button>
                  </td>
                  {data.questions.map((q, i) => (
                    <td key={q.question_id} className={cell}>
                      <div className="max-w-64 truncate" title={cells[i]}>
                        {cells[i]}
                      </div>
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <nav
        aria-label="Pages"
        className="mt-4 flex items-center justify-end gap-2 text-sm text-ink-muted"
      >
        <span className="mr-2 tabular-nums" aria-live="polite">
          {first}–{first + data.items.length - 1} of {data.total}
        </span>
        {(
          [
            ["First page", ChevronsLeft, 1, page === 1],
            ["Previous page", ChevronLeft, page - 1, page === 1],
            ["Next page", ChevronRight, page + 1, page >= lastPage],
            ["Last page", ChevronsRight, lastPage, page >= lastPage],
          ] as const
        ).map(([label, Icon, target, disabled]) => (
          <Button
            key={label}
            variant="secondary"
            size="icon"
            aria-label={label}
            disabled={disabled}
            onClick={() => goTo(target)}
          >
            <Icon />
          </Button>
        ))}
      </nav>

      <PlansModal open={plansOpen} onClose={() => setPlansOpen(false)} />
      <ResponseDrawer
        response={data.items[index]}
        questions={data.questions}
        onClose={() => setOpenId(null)}
        onPrev={prev && (() => show(prev.id))}
        onNext={next && (() => show(next.id))}
        onDelete={onDelete}
        returnFocus={focusRow}
      />
    </>
  );
}
