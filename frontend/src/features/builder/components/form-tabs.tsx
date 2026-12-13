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
    <nav aria-label="Form sections" className="mx-auto flex h-full min-w-max items-center">
      {TABS.map(({ segment, label }) => (
        <Link
          key={segment}
          href={`/forms/${formId}/${segment}`}
          aria-current={current === segment ? "page" : undefined}
          className={cn(
            "flex h-full shrink-0 items-center whitespace-nowrap border-b-2 px-2.5 py-2 text-sm font-medium transition-colors sm:px-3.5",
            current === segment
              ? "border-current text-current"
              : "border-transparent opacity-70 hover:opacity-100",
          )}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
