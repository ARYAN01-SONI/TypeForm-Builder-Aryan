import type { QuestionOut, QuestionUpdate } from "@/types/api";
import { applyEdit, mergeEdits, rememberOptionIds, toUpdate, type QuestionEdit } from "./questions";
import { createSaveQueue } from "./save-queue";

export type SaveStatus = "saved" | "saving" | "failed";

/** Where the builder keeps questions (the query cache) and how it saves one (the API). */
export interface QuestionStore {
  read: (id: string) => QuestionOut | undefined;
  write: (id: string, question: QuestionOut) => void;
  save: (id: string, body: QuestionUpdate) => Promise<QuestionOut>;
  onError: (error: unknown) => void;
}

/**
 * Optimistic question edits with debounced saves (ADR-0006). Before the first unsaved edit to a
 * question, its server copy is kept; if a save fails, the question goes back to that copy
 * (no network needed) and the status stays "failed" until a later save succeeds.
 */
export function createAutosave({
  delay,
  onStatus,
}: {
  delay: number;
  onStatus: (status: SaveStatus) => void;
}) {
  const serverCopies = new Map<string, QuestionOut>();
  /** Draft option ID → the ID the server gave it. */
  const realOptionIds = new Map<string, string>();
  let failed = false;

  const queue = createSaveQueue<QuestionEdit>({
    delay,
    merge: mergeEdits,
    onBusyChange: (busy) => onStatus(busy ? "saving" : failed ? "failed" : "saved"),
  });

  /** Failed saves per question. A save queued before a failure builds on the rolled-back edit. */
  const failures = new Map<string, number>();

  const send = (store: QuestionStore, id: string) => {
    const queuedAfter = failures.get(id) ?? 0;
    return async (edit: QuestionEdit) => {
      if ((failures.get(id) ?? 0) !== queuedAfter) return;
      try {
        const saved = await store.save(id, toUpdate(edit, realOptionIds));
        rememberOptionIds(edit.options, saved.options, realOptionIds);
        serverCopies.set(id, saved);
        failed = false;
      } catch (error) {
        queue.discard(id);
        const copy = serverCopies.get(id);
        const current = store.read(id);
        if (copy && current) store.write(id, { ...copy, position: current.position });
        failures.set(id, queuedAfter + 1);
        failed = true;
        store.onError(error);
      }
    };
  };

  return {
    /** A function edit is computed from the latest stored question, not a stale render. */
    edit(
      store: QuestionStore,
      id: string,
      change: QuestionEdit | ((question: QuestionOut) => QuestionEdit),
    ) {
      const current = store.read(id);
      if (!current) return;
      const edit = typeof change === "function" ? change(current) : change;
      if (!serverCopies.has(id)) serverCopies.set(id, current);
      store.write(id, applyEdit(current, edit));
      queue.queue(id, edit, send(store, id));
    },
    discard(id: string) {
      queue.discard(id);
      serverCopies.delete(id);
    },
    flush: () => queue.flush(),
    get busy() {
      return queue.busy;
    },
  };
}
