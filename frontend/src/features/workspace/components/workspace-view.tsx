"use client";

import { useQuery } from "@tanstack/react-query";
import { LayoutGrid, Plus } from "lucide-react";
import { useState } from "react";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { EmptyState } from "@/components/common/empty-state";
import { Button } from "@/components/ui/button";
import { formsQuery, useRenameForm } from "@/lib/api/forms";
import { cn } from "@/lib/utils";
import type { FormListItem } from "@/types/api";
import { useCreateForm, useDeleteForm, useDuplicateForm } from "../api";
import { FormRow, rowGrid } from "./form-row";
import { RenameDialog } from "./rename-dialog";

export function WorkspaceView() {
  const { data: forms, error, refetch } = useQuery(formsQuery);
  const create = useCreateForm();
  const rename = useRenameForm();
  const duplicate = useDuplicateForm();
  const remove = useDeleteForm();
  const [renaming, setRenaming] = useState<FormListItem | null>(null);
  const [deleting, setDeleting] = useState<FormListItem | null>(null);

  const createButton = (
    <Button onClick={() => create.mutate()} disabled={create.isPending}>
      <Plus /> {create.isPending ? "Creating…" : "Create a new form"}
    </Button>
  );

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

      <section className="mt-6 overflow-hidden rounded-xl border border-line bg-panel">
        {error ? (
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
        ) : forms?.length === 0 ? (
          <EmptyState
            icon={LayoutGrid}
            title="No forms yet"
            description="Create your first form. It only takes a minute."
            action={createButton}
          />
        ) : (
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
              {forms
                ? forms.map((form) => (
                    <FormRow
                      key={form.id}
                      form={form}
                      onRename={() => setRenaming(form)}
                      onDuplicate={() => duplicate.mutate(form.id)}
                      onDelete={() => setDeleting(form)}
                    />
                  ))
                : Array.from({ length: 3 }, (_, i) => (
                    <li key={i} className="flex items-center gap-3 px-4 py-3" aria-hidden>
                      <span className="size-10 animate-pulse rounded-md bg-canvas" />
                      <span className="h-4 w-48 animate-pulse rounded bg-canvas" />
                    </li>
                  ))}
            </ul>
          </>
        )}
      </section>

      {renaming && (
        <RenameDialog
          title={renaming.title}
          onRename={(title) => rename.mutate({ formId: renaming.id, title })}
          onClose={() => setRenaming(null)}
        />
      )}
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete “${deleting?.title}”?`}
        description={`The form and its ${deleting?.response_count ?? 0} responses are deleted for good.`}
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
