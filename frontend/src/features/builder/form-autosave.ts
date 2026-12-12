import type { FormDetail, FormUpdate } from "@/types/api";
import type { SaveStatus } from "./autosave";
import { mergeJson } from "./form-edit";
import { createSaveQueue } from "./save-queue";

/** A local edit to the form's theme or settings; autosaved as a PATCH. `null` clears a key. */
export type FormEdit = Pick<FormUpdate, "theme" | "settings">;
export type FormLook = Pick<FormDetail, "theme" | "settings">;

/** Where the builder keeps the form (the query cache) and how it saves it (the API). */
export interface FormStore {
  read: (id: string) => FormLook | undefined;
  write: (id: string, look: FormLook) => void;
  save: (id: string, body: FormEdit) => Promise<FormLook>;
  onError: (error: unknown) => void;
}

/**
 * Optimistic theme/settings edits with debounced, merged saves, like `createAutosave` for
 * questions: a failed save rolls the form back to its last saved copy, and saves queued before
 * that failure are skipped (they were built on the rolled-back edits).
 */
export function createFormAutosave({
  delay,
  onStatus,
}: {
  delay: number;
  onStatus: (status: SaveStatus) => void;
}) {
  const saved = new Map<string, FormLook>();
  const failures = new Map<string, number>();
  const failed = new Set<string>();
  const queue = createSaveQueue<FormEdit>({
    delay,
    merge: mergeJson,
    onBusyChange: (busy) => onStatus(busy ? "saving" : failed.size ? "failed" : "saved"),
  });

  const send = (store: FormStore, id: string) => {
    const queuedAfter = failures.get(id) ?? 0;
    return async (body: FormEdit) => {
      if ((failures.get(id) ?? 0) !== queuedAfter) return;
      try {
        const { theme, settings } = await store.save(id, body);
        saved.set(id, { theme, settings });
        failed.delete(id);
      } catch (error) {
        queue.discard(id);
        const copy = saved.get(id);
        if (copy) store.write(id, copy);
        failures.set(id, queuedAfter + 1);
        failed.add(id);
        store.onError(error);
      }
    };
  };

  return {
    edit(store: FormStore, id: string, edit: FormEdit) {
      const current = store.read(id);
      if (!current) return;
      if (!saved.has(id)) saved.set(id, current);
      store.write(id, mergeJson(current, edit));
      queue.queue(id, edit, send(store, id));
    },
    flush: () => queue.flush(),
    get busy() {
      return queue.busy;
    },
  };
}
