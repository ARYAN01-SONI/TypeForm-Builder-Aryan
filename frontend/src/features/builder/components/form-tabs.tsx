"use client";

import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { segment: "create", label: "Create" },
  { segment: "workflow", label: "Workflow" },
  { segment: "connect", label: "Connect" },
  { segment: "share", label: "Share" },
  { segment: "results", label: "Results" },
];

export function FormTabs({ formId }: { formId: string }) {
  const current = useSelectedLayoutSegment();
  return (
    <nav aria-label="Form sections" className="flex h-full">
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
