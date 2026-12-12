"use client";

import { useQuery } from "@tanstack/react-query";
import { LayoutGrid, List, Plus, Search } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { EmptyState } from "@/components/common/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { formsQuery, useRenameForm } from "@/lib/api/forms";
import { cn } from "@/lib/utils";
import type { FormListItem } from "@/types/api";
import { useCreateForm, useDeleteForm, useDuplicateForm } from "../api";
import { FormCard, FormRow, rowGrid } from "./form-item";
import { RenameDialog } from "./rename-dialog";

type Sort = "updated" | "name";

export function WorkspaceView() {
  const { data: forms, error, refetch } = useQuery(formsQuery);
  const create = useCreateForm();
  const rename = useRenameForm();
  const duplicate = useDuplicateForm();
  const remove = useDeleteForm();
  const [renaming, setRenaming] = useState<FormListItem | null>(null);
  const [deleting, setDeleting] = useState<FormListItem | null>(null);
  const [view, setView] = useState<"list" | "grid">("list");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<Sort>("updated");

  // The API already returns the most recently updated first.
  const needle = search.trim().toLowerCase();
  const shown = forms
    ?.filter((f) => f.title.toLowerCase().includes(needle))
    .sort((a, b) => (sort === "name" ? a.title.localeCompare(b.title) : 0));

  const createButton = (
    <Button onClick={() => create.mutate()} disabled={create.isPending}>
      <Plus /> {create.isPending ? "Creating…" : "Create a new form"}
    </Button>
  );
  const itemProps = (form: FormListItem) => ({
    form,
    onRename: () => setRenaming(form),
    onDuplicate: () => duplicate.mutate(form.id),
    onDelete: () => setDeleting(form),
  });

  let content;
  if (error) {
    content = (
      <EmptyState
        icon={LayoutGrid}
        title="Couldn't load your forms"
        description={error.message}
        action={
          <Button variant="secondary" onClick={() => refetch()}>
            Try again
          </Button>
        }
      />
    );
  } else if (forms?.length === 0) {
    content = (
      <EmptyState
        icon={LayoutGrid}
        title="No forms yet"
        description="Create your first form. It only takes a minute."
        action={createButton}
      />
    );
  } else if (shown?.length === 0) {
    content = <EmptyState icon={Search} title={`No forms match “${search.trim()}”`} />;
  } else {
    content = (
      <>
        <div
          className={cn(
            rowGrid,
            "border-b border-line px-4 py-2.5 text-xs font-medium text-ink-subtle",
          )}
        >
          <span>Name</span>
          <span>Responses</span>
          <span>Updated</span>
        </div>
        <ul className="divide-y divide-line">
          {shown
            ? shown.map((form) => <FormRow key={form.id} {...itemProps(form)} />)
            : Array.from({ length: 3 }, (_, i) => (
                <li key={i} className="flex items-center gap-3 px-4 py-3" aria-hidden>
                  <span className="size-10 animate-pulse rounded-md bg-canvas" />
                  <span className="h-4 w-48 animate-pulse rounded bg-canvas" />
                </li>
              ))}
        </ul>
      </>
    );
  }
  const count = deleting?.response_count ?? 0;

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">My workspace</h1>
          {forms && (
            <p className="mt-1 text-sm text-ink-muted">
              {forms.length} {forms.length === 1 ? "form" : "forms"}
            </p>
          )}
        </div>
        {createButton}
      </div>

      {!!forms?.length && <Toolbar {...{ search, setSearch, sort, setSort, view, setView }} />}
      {view === "grid" && shown?.length ? (
        <ul className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3">
          {shown.map((form) => (
            <FormCard key={form.id} {...itemProps(form)} />
          ))}
        </ul>
      ) : (
        <section className="mt-4 overflow-hidden rounded-xl border border-line bg-panel">
          {content}
        </section>
      )}

      {renaming && (
        <RenameDialog
          title={renaming.title}
          onRename={(title) =>
            rename.mutate(
              { formId: renaming.id, title },
              { onSuccess: () => toast.success("Form renamed") },
            )
          }
          onClose={() => setRenaming(null)}
        />
      )}
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete “${deleting?.title}”?`}
        description={
          count
            ? `The form and its ${count} ${count === 1 ? "response" : "responses"} are deleted for good.`
            : "The form is deleted for good."
        }
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          if (deleting) remove.mutate(deleting.id);
          setDeleting(null);
        }}
      />
    </>
  );
}

function Toolbar({
  search,
  setSearch,
  sort,
  setSort,
  view,
  setView,
}: {
  search: string;
  setSearch: (search: string) => void;
  sort: Sort;
  setSort: (sort: Sort) => void;
  view: "list" | "grid";
  setView: (view: "list" | "grid") => void;
}) {
  return (
    <div className="mt-6 flex items-center gap-2">
      <div className="relative w-64">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-subtle" />
        <Input
          type="search"
          aria-label="Search forms"
          placeholder="Search forms"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-9 pl-9"
        />
      </div>
      <Select value={sort} onValueChange={(value) => setSort(value as Sort)}>
        <SelectTrigger aria-label="Sort forms" className="ml-auto h-9 w-40" />
        <SelectContent>
          <SelectItem value="updated">Last updated</SelectItem>
          <SelectItem value="name">Name</SelectItem>
        </SelectContent>
      </Select>
      <div
        role="group"
        aria-label="View"
        className="flex rounded-md border border-line bg-panel p-0.5"
      >
        {(
          [
            { value: "list", label: "List view", Icon: List },
            { value: "grid", label: "Grid view", Icon: LayoutGrid },
          ] as const
        ).map(({ value, label, Icon }) => (
          <button
            key={value}
            type="button"
            aria-label={label}
            aria-pressed={view === value}
            onClick={() => setView(value)}
            className={cn(
              "grid size-7 place-items-center rounded text-ink-muted hover:text-ink",
              view === value && "bg-canvas text-ink",
            )}
          >
            <Icon className="size-4" />
          </button>
        ))}
      </div>
    </div>
  );
}
