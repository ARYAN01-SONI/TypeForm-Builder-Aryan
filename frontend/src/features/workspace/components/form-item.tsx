"use client";

import { useQueryClient } from "@tanstack/react-query";
import { ChartColumn, Copy, Link2, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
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

export const rowGrid = "grid grid-cols-[minmax(0,1fr)_7rem_9rem_2.5rem] items-center gap-4";

export function FormRow({
  form,
  onRename,
  onDuplicate,
  onDelete,
}: {
  form: FormListItem;
  onRename: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const queryClient = useQueryClient();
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
          <Link
            href={`/forms/${form.id}/create`}
            onMouseEnter={() => queryClient.prefetchQuery(formQuery(form.id))}
            // The link covers the whole row; the menu sits above it.
            className="block truncate font-medium text-ink after:absolute after:inset-0"
          >
            {form.title}
          </Link>
          <span
            className={cn(
              "mt-0.5 inline-flex items-center gap-1.5 text-xs",
              published ? "text-green-700" : "text-ink-subtle",
            )}
          >
            <span
              className={cn("size-1.5 rounded-full", published ? "bg-green-600" : "bg-ink-subtle")}
            />
            {published ? "Published" : "Draft"}
          </span>
        </div>
      </div>
      <span className="text-sm text-ink-muted tabular-nums">{form.response_count}</span>
      <span className="text-sm text-ink-muted">{dateFormat.format(new Date(form.updated_at))}</span>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={`Actions for ${form.title}`}
          className="relative z-10 grid size-8 place-items-center rounded-md text-ink-muted hover:bg-line hover:text-ink data-[state=open]:bg-line"
        >
          <MoreHorizontal className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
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
          {published && (
            <DropdownMenuItem onSelect={() => copyLink(form.public_url)}>
              <Link2 /> Copy link
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem destructive onSelect={onDelete}>
            <Trash2 /> Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}
