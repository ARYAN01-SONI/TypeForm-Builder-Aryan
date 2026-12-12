import type { FormUpdate } from "@/types/api";

/** A local edit to the form's theme or settings; autosaved as a PATCH. `null` clears a key. */
export type FormEdit = Pick<FormUpdate, "theme" | "settings">;

const isObject = (value: unknown): value is object => typeof value === "object" && value !== null;

/**
 * Merges like the backend's PATCH: objects key by key, anything else (`null` too) replaces.
 * It applies an edit to the cached form, and combines edits waiting to be saved.
 */
export function mergeJson<T extends object>(base: T, patch: object): T {
  const merged = { ...base } as Record<string, unknown>;
  for (const [key, value] of Object.entries(patch)) {
    const current = merged[key];
    merged[key] = isObject(value) && isObject(current) ? mergeJson(current, value) : value;
  }
  return merged as T;
}
