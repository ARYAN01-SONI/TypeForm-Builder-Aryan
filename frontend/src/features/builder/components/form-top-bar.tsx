"use client";

import { useQuery } from "@tanstack/react-query";
import { Check, ChevronRight, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { LogoMark } from "@/components/common/logo";
import { UserAvatar } from "@/components/common/user-avatar";
import { formQuery, useRenameForm } from "@/lib/api/forms";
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
        <Link href="/workspace" className="shrink-0 px-1 text-ink-muted hover:text-ink">
          My workspace
        </Link>
        <ChevronRight className="size-4 shrink-0 text-ink-subtle" aria-hidden />
        <FormTitle formId={formId} />
      </div>
      <FormTabs formId={formId} />
      <div className="flex items-center justify-end gap-2">
        <SaveStatus />
        <PublishControls formId={formId} />
        <UserAvatar />
      </div>
    </header>
  );
}

/** Inline-editable title; saved on blur or Enter. */
function FormTitle({ formId }: { formId: string }) {
  const { data: form } = useQuery(formQuery(formId));
  const rename = useRenameForm();
  const [draft, setDraft] = useState<string | null>(null);
  if (!form) return <span className="h-5 w-32 animate-pulse rounded bg-canvas" />;

  const commit = () => {
    const title = draft?.trim();
    setDraft(null);
    if (title && title !== form.title) rename.mutate({ formId, title });
  };

  return (
    <input
      aria-label="Form title"
      value={draft ?? form.title}
      maxLength={500}
      onFocus={() => setDraft(form.title)}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
      className="field-sizing-content max-w-72 min-w-12 truncate rounded-md px-1.5 py-1 font-medium text-ink outline-none hover:bg-canvas focus:bg-panel focus:ring-2 focus:ring-answer/30"
    />
  );
}

function SaveStatus() {
  const saving = useBuilderStore((s) => s.saving);
  return (
    <span
      aria-live="polite"
      className="mr-2 hidden items-center gap-1 text-xs text-ink-subtle lg:inline-flex"
    >
      {saving ? (
        <>
          <LoaderCircle className="size-3.5 animate-spin" /> Saving…
        </>
      ) : (
        <>
          <Check className="size-3.5" /> Saved
        </>
      )}
    </span>
  );
}
