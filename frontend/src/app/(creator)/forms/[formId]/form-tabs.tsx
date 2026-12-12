"use client";

import Link from "next/link";
import { useParams, useSelectedLayoutSegment } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { segment: "create", label: "Create" },
  { segment: "workflow", label: "Workflow" },
  { segment: "connect", label: "Connect" },
  { segment: "share", label: "Share" },
  { segment: "results", label: "Results" },
];

export function FormTabs() {
  const { formId } = useParams<{ formId: string }>();
  const current = useSelectedLayoutSegment();
  return (
    <nav aria-label="Form sections" className="flex h-full gap-1 overflow-x-auto">
      {TABS.map(({ segment, label }) => (
        <Link
          key={segment}
          href={`/forms/${formId}/${segment}`}
          aria-current={current === segment ? "page" : undefined}
          className={cn(
            "flex items-center border-b-2 px-3 text-sm font-medium transition-colors",
            current === segment
              ? "border-ink text-ink"
              : "border-transparent text-ink-muted hover:text-ink",
          )}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

export function FormTabsFallback() {
  return (
    <div className="flex h-full gap-1" aria-hidden>
      {TABS.map(({ label }) => (
        <span key={label} className="flex items-center px-3 text-sm font-medium text-ink-subtle">
          {label}
        </span>
      ))}
    </div>
  );
}
