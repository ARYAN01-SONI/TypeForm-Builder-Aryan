"use client";

import { useQuery } from "@tanstack/react-query";
import { Check, ChevronRight, CircleAlert, LoaderCircle, Palette } from "lucide-react";
import Link from "next/link";
import { useParams, useSelectedLayoutSegment } from "next/navigation";
import { useState } from "react";
import { LogoMark } from "@/components/common/logo";
import { UserAvatar } from "@/components/common/user-avatar";
import { Button } from "@/components/ui/button";
import { formQuery, useRenameForm } from "@/lib/api/forms";
import { cn } from "@/lib/utils";
import { useBuilderStore } from "../store";
import { FormTabs } from "./form-tabs";
import { PublishControls } from "./publish-controls";

/** Typeform-style bar: workspace › title | Create · Workflow · Connect · Share · Results | publish. */
export function FormTopBar() {
  const { formId } = useParams<{ formId: string }>();
  return (
    <header className="grid h-14 shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-4 border-b border-line bg-panel px-4">
      <div className="flex min-w-0 items-center gap-1.5 text-sm">
        <Link href="/workspace" aria-label="Workspace" className="shrink-0 text-ink">
          <LogoMark className="size-6" />
        </Link>
        {/* On narrower screens the logo alone links back, leaving room for the title. */}
        <Link
          href="/workspace"
          className="hidden shrink-0 px-1 text-ink-muted hover:text-ink xl:block"
        >
          My workspace
        </Link>
        <FormTitle formId={formId} />
      </div>
      <FormTabs formId={formId} />
      <div className="flex items-center justify-end gap-2">
        <SaveStatus />
        <DesignButton />
        <PublishControls formId={formId} />
        <UserAvatar />
      </div>
    </header>
  );
}

/** Inline-editable title; saved on blur or Enter. */
function FormTitle({ formId }: { formId: string }) {
  const { data: form, isError } = useQuery(formQuery(formId));
  const rename = useRenameForm();
  const [draft, setDraft] = useState<string | null>(null);
  // On a load error the page below explains it and offers a retry.
  if (isError) return null;
  const chevron = <ChevronRight className="size-4 shrink-0 text-ink-subtle" aria-hidden />;
  if (!form) {
    return (
      <>
        {chevron}
        <span className="h-5 w-32 animate-pulse rounded bg-canvas" />
      </>
    );
  }

  const commit = () => {
    const title = draft?.trim();
    setDraft(null);
    if (title && title !== form.title) rename.mutate({ formId, title });
  };

  return (
    <>
      {chevron}
      <input
        aria-label="Form title"
        value={draft ?? form.title}
        maxLength={500}
        onFocus={() => setDraft(form.title)}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        className="field-sizing-content max-w-72 min-w-28 truncate rounded-md px-1.5 py-1 font-medium text-ink outline-none hover:bg-canvas focus:bg-panel focus:ring-2 focus:ring-answer/30"
      />
    </>
  );
}

/** Opens the Design panel in place of the question settings (Create tab only). */
function DesignButton() {
  const open = useBuilderStore((s) => s.designOpen);
  const setOpen = useBuilderStore((s) => s.setDesignOpen);
  if (useSelectedLayoutSegment() !== "create") return null;
  return (
    <Button
      variant="ghost"
      size="sm"
      aria-expanded={open}
      aria-controls={open ? "design-panel" : undefined}
      onClick={() => setOpen(!open)}
      className="aria-expanded:bg-canvas aria-expanded:text-ink"
    >
      <Palette /> Design
    </Button>
  );
}

const STATUS = {
  saving: { icon: <LoaderCircle className="size-3.5 animate-spin" />, label: "Saving…" },
  saved: { icon: <Check className="size-3.5" />, label: "Saved" },
  failed: { icon: <CircleAlert className="size-3.5" />, label: "Not saved" },
};

function SaveStatus() {
  const status = useBuilderStore((s) => s.saveStatus);
  return (
    <span
      aria-live="polite"
      title={status === "failed" ? "Your last change couldn't be saved and was undone." : undefined}
      className={cn(
        "mr-2 hidden items-center gap-1 text-xs whitespace-nowrap lg:inline-flex",
        status === "failed" ? "text-danger" : "text-ink-subtle",
      )}
    >
      {STATUS[status].icon} {STATUS[status].label}
    </span>
  );
}
