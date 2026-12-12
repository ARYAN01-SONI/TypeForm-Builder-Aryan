"use client";

import { useQuery } from "@tanstack/react-query";
import { ChartColumn, Inbox, Share2 } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { EmptyState } from "@/components/common/empty-state";
import { Button, buttonClass } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { summaryQuery } from "../api";
import { ResponsesTab } from "./responses-tab";
import { SummaryTab } from "./summary-tab";

const TABS = [
  { id: "summary", label: "Summary" },
  { id: "responses", label: "Responses" },
] as const;

type Tab = (typeof TABS)[number]["id"];

/** The Results tab: Summary | Responses, with the response count in the header. */
export function ResultsView() {
  const { formId } = useParams<{ formId: string }>();
  const { data: summary } = useQuery(summaryQuery(formId));
  const [tab, setTab] = useState<Tab>("summary");
  const total = summary?.total_responses;

  return (
    <>
      <div className="sticky top-0 z-30 shrink-0 border-b border-line bg-panel">
        <div className="flex h-12 items-center justify-between gap-4 px-6">
          <div role="tablist" aria-label="Results views" className="flex h-full">
            {TABS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={cn(
                  "border-b-2 px-3 text-sm font-medium transition-colors",
                  tab === id
                    ? "border-ink text-ink"
                    : "border-transparent text-ink-muted hover:text-ink",
                )}
              >
                {label}
              </button>
            ))}
          </div>
          {total !== undefined && (
            <p className="text-sm text-ink-muted">
              <span className="font-semibold text-ink tabular-nums">{total}</span>{" "}
              {total === 1 ? "response" : "responses"}
            </p>
          )}
        </div>
      </div>
      <div className="w-full px-6 py-8">
        <ResultsBody formId={formId} tab={tab} />
      </div>
    </>
  );
}

function ResultsBody({ formId, tab }: { formId: string; tab: Tab }) {
  const { data: summary, error, refetch } = useQuery(summaryQuery(formId));

  if (error)
    return (
      <EmptyState
        icon={ChartColumn}
        title="Couldn't load the results"
        description={error.message}
        action={
          <Button variant="secondary" onClick={() => refetch()}>
            Try again
          </Button>
        }
      />
    );
  if (!summary)
    return (
      <div className="mx-auto max-w-3xl space-y-6" aria-hidden>
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="h-52 animate-pulse rounded-xl bg-panel" />
        ))}
      </div>
    );
  if (summary.total_responses === 0)
    return (
      <EmptyState
        icon={Inbox}
        title="No responses yet"
        description="Share your form to start collecting answers. Each response shows up here as soon as it's submitted."
        action={
          <Link href={`/forms/${formId}/share`} className={buttonClass()}>
            <Share2 /> Share your form
          </Link>
        }
        className="mx-auto max-w-3xl rounded-xl border border-line bg-panel"
      />
    );
  return tab === "summary" ? <SummaryTab summary={summary} /> : <ResponsesTab formId={formId} />;
}
