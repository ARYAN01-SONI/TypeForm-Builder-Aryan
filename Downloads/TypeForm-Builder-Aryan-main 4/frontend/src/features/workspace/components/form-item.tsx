"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  ChartColumn,
  Copy,
  ExternalLink,
  Eye,
  FileDown,
  Link2,
  MoreHorizontal,
  Pencil,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { LogoMark } from "@/components/common/logo";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formQuery } from "@/lib/api/forms";
import { copyLink } from "@/lib/notify";
import { cn } from "@/lib/utils";
import type { FormListItem } from "@/types/api";

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

export const rowGrid =
  "grid grid-cols-[minmax(0,1fr)_auto_6rem_8rem_2.5rem] items-center gap-3 sm:gap-4";

export interface FormItemProps {
  form: FormListItem;
  onPreview: () => void;
  onDownloadPdf: () => void;
  onRename: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

export function FormRow(props: FormItemProps) {
  const { form } = props;
  const published = form.status === "published";
  return (
    <li className={cn(rowGrid, "relative px-4 py-3 transition-colors hover:bg-canvas/60")}>
      <div className="flex min-w-0 items-center gap-3">
        <span
          className={cn(
            "grid size-10 shrink-0 place-items-center rounded-md",
            published ? "bg-answer/10 text-answer" : "bg-canvas text-ink-subtle",
          )}
        >
          <LogoMark className="size-5" />
        </span>
        <div className="min-w-0">
          <FormLink form={form} className="block truncate font-medium" />
          <Status published={published} />
        </div>
      </div>

      {/* Quick Preview + Direct Public Link */}
      <div className="relative z-10 flex items-center gap-1.5">
        <button
          type="button"
          onClick={props.onPreview}
          className="inline-flex items-center gap-1 rounded-full border border-line bg-panel px-2.5 py-1 text-[11px] font-semibold text-ink transition hover:bg-canvas"
          title="Preview this form right here"
        >
          <Eye className="size-3" /> Preview
        </button>
        <Link
          href={`/forms/${form.id}/results`}
          className="hidden items-center gap-1 rounded-full border border-line bg-panel px-2.5 py-1 text-[11px] font-semibold text-ink-muted transition hover:text-ink sm:inline-flex"
          title="View submitted responses & data"
        >
          <ChartColumn className="size-3" /> Data
        </Link>
        {published && (
          <a
            href={form.public_url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-full border border-emerald-600/25 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 transition hover:bg-emerald-500/20"
            title="Tap to open live public form"
          >
            Open Link <ExternalLink className="size-3" />
          </a>
        )}
      </div>

      <span className="text-sm text-ink-muted tabular-nums">{form.response_count}</span>
      <span className="hidden text-sm text-ink-muted sm:inline">
        {dateFormat.format(new Date(form.updated_at))}
      </span>
      <FormMenu {...props} />
    </li>
  );
}

export function FormCard(props: FormItemProps) {
  const { form } = props;
  const published = form.status === "published";
  return (
    <li className="relative flex flex-col overflow-hidden rounded-xl border border-line bg-panel transition-shadow hover:shadow-md">
      {/* Always there, so cards with and without a theme line up. */}
      <span
        className="h-1 shrink-0"
        style={{ background: form.accent_color ?? "transparent" }}
        aria-hidden
      />
      <div
        className={cn(
          "flex h-36 flex-col justify-between p-4",
          published ? "bg-answer/10 text-answer" : "bg-canvas text-ink-subtle",
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <LogoMark className="size-5" />
          <div className="relative z-10 flex items-center gap-1.5">
            <button
              type="button"
              onClick={props.onPreview}
              className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-ink shadow-xs hover:bg-white"
            >
              <Eye className="size-3" /> Preview
            </button>
            {published && (
              <a
                href={form.public_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 shadow-xs hover:bg-white"
              >
                Open <ExternalLink className="size-3" />
              </a>
            )}
          </div>
        </div>
        <FormLink form={form} className="line-clamp-3 font-semibold" />
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-line py-2 pr-2 pl-4">
        <div className="min-w-0 text-xs text-ink-muted">
          <Status published={published} />
          <p className="mt-0.5 truncate">
            {form.response_count} {form.response_count === 1 ? "response" : "responses"} · Updated{" "}
            {dateFormat.format(new Date(form.updated_at))}
          </p>
        </div>
        <FormMenu {...props} />
      </div>
    </li>
  );
}

/** Opens the builder; its ::after covers the whole item, so the menu sits above it. */
function FormLink({ form, className }: { form: FormListItem; className: string }) {
  const queryClient = useQueryClient();
  return (
    <Link
      href={`/forms/${form.id}/create`}
      onMouseEnter={() => queryClient.prefetchQuery(formQuery(form.id))}
      className={cn("text-ink after:absolute after:inset-0", className)}
    >
      {form.title}
    </Link>
  );
}

function Status({ published }: { published: boolean }) {
  return (
    <span
      className={cn(
        "mt-0.5 inline-flex items-center gap-1.5 text-xs",
        published ? "text-green-700" : "text-ink-subtle",
      )}
    >
      <span className={cn("size-1.5 rounded-full", published ? "bg-green-600" : "bg-ink-subtle")} />
      {published ? "Published" : "Draft"}
    </span>
  );
}

function FormMenu({
  form,
  onPreview,
  onDownloadPdf,
  onRename,
  onDuplicate,
  onDelete,
}: FormItemProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Actions for ${form.title}`}
        className="relative z-10 grid size-8 place-items-center rounded-md text-ink-muted hover:bg-line hover:text-ink data-[state=open]:bg-line"
      >
        <MoreHorizontal className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={onPreview}>
          <Eye /> Live Preview
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onDownloadPdf}>
          <FileDown /> Download PDF
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href={`/forms/${form.id}/create`}>
            <Pencil /> Edit in Builder
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onRename}>
          <Pencil /> Rename
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onDuplicate}>
          <Copy /> Duplicate
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href={`/forms/${form.id}/results`}>
            <ChartColumn /> Open results
          </Link>
        </DropdownMenuItem>
        {form.status === "published" && (
          <>
            <DropdownMenuItem asChild>
              <a href={form.public_url} target="_blank" rel="noreferrer">
                <ExternalLink /> Open Public Link
              </a>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => copyLink(form.public_url)}>
              <Link2 /> Copy link
            </DropdownMenuItem>
          </>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem destructive onSelect={onDelete}>
          <Trash2 /> Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
