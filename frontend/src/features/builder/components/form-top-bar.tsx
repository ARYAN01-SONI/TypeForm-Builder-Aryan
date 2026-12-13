"use client";

import { useQuery } from "@tanstack/react-query";
import { useHydrated } from "@/lib/auth/auth-store";
import { useAppTheme } from "@/lib/app-theme-store";
import { Check, ChevronRight, CircleAlert, LoaderCircle, Palette } from "lucide-react";
import Link from "next/link";
import { useParams, useSelectedLayoutSegment } from "next/navigation";
import { useState } from "react";
import { AppThemeSwitcher } from "@/components/common/app-theme-switcher";
import { LanguageSwitcher } from "@/components/common/language-switcher";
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
  const hydrated = useHydrated();
  const { theme } = useAppTheme();
  const activeThemeId = hydrated ? theme.id : "light";
  return (
    <header
      className={cn(
        "flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1.5 border-b px-3 py-2 transition-colors duration-300 2xl:h-14 2xl:flex-nowrap 2xl:px-4 2xl:py-0",
        activeThemeId === "dark-purple"
          ? "border-[#321E66] bg-[#1B0F3A] text-white"
          : activeThemeId === "midnight-blue"
            ? "border-[#1E315E] bg-[#0F1B38] text-white"
            : activeThemeId === "emerald-dark"
              ? "border-[#174A3A] bg-[#0C2920] text-white"
              : "border-line bg-panel text-ink",
      )}
    >
      <div className="flex min-w-0 max-w-[200px] items-center gap-1.5 text-sm sm:max-w-[260px]">
        <Link href="/workspace" aria-label="Workspace" className="shrink-0 text-current">
          <LogoMark className="size-6" />
        </Link>
        {/* On narrower screens the logo alone links back, leaving room for the title. */}
        <Link
          href="/workspace"
          className="hidden shrink-0 px-1 opacity-75 hover:opacity-100 2xl:block"
        >
          My workspace
        </Link>
        <FormTitle formId={formId} />
      </div>
      <div className="order-3 flex w-full overflow-x-auto border-t border-current/10 pt-1 2xl:order-none 2xl:h-full 2xl:w-auto 2xl:border-t-0 2xl:pt-0">
        <FormTabs formId={formId} />
      </div>
      <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
        <SaveStatus />
        <DesignButton />
        <PublishControls formId={formId} />
        <AppThemeSwitcher compact />
        <LanguageSwitcher variant="light" />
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
  const chevron = <ChevronRight className="size-4 shrink-0 opacity-50" aria-hidden />;
  if (!form) {
    return (
      <>
        {chevron}
        <span className="h-5 w-28 animate-pulse rounded bg-current/10" />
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
        className="min-w-0 max-w-32 truncate rounded-md bg-transparent px-1.5 py-1 font-medium text-current outline-none hover:bg-current/10 focus:ring-2 focus:ring-answer/30 sm:max-w-44"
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
      className="aria-expanded:bg-current/10"
    >
      <Palette /> <span className="hidden sm:inline">Design</span>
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
        "mr-1 hidden items-center gap-1 text-xs whitespace-nowrap lg:inline-flex",
        status === "failed" ? "text-danger" : "opacity-65",
      )}
    >
      {STATUS[status].icon} {STATUS[status].label}
    </span>
  );
}
