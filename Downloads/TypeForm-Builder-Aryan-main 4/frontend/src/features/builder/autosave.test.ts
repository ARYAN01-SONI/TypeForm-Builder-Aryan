import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { QuestionOut } from "@/types/api";
import { createAutosave, type QuestionStore, type SaveStatus } from "./autosave";

const question: QuestionOut = {
  id: "q1",
  type: "short_text",
  title: "Saved title",
  description: null,
  required: false,
  position: 0,
  properties: {},
  options: [],
};

function setup(save: QuestionStore["save"]) {
  const questions = new Map([[question.id, question]]);
  const statuses: SaveStatus[] = [];
  const store: QuestionStore = {
    read: (id) => questions.get(id),
    write: (id, q) => void questions.set(id, q),
    save: vi.fn(save),
    onError: vi.fn(),
  };
  const autosave = createAutosave({ delay: 600, onStatus: (s) => statuses.push(s) });
  return { autosave, store, questions, statuses };
}

describe("createAutosave", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("shows edits at once and saves them merged after the delay", async () => {
    const { autosave, store, questions, statuses } = setup(
      async (_, body) =>
        ({
          ...question,
          ...body,
        }) as QuestionOut,
    );
    autosave.edit(store, "q1", { title: "New" });
    autosave.edit(store, "q1", { required: true });
    expect(questions.get("q1")).toMatchObject({ title: "New", required: true });
    await vi.advanceTimersByTimeAsync(600);
    expect(store.save).toHaveBeenCalledExactlyOnceWith("q1", { title: "New", required: true });
    expect(statuses).toEqual(["saving", "saved"]);
  });

  it("rolls a failed save back to the server copy without a request, and reports it", async () => {
    const { autosave, store, questions, statuses } = setup(() =>
      Promise.reject(new Error("offline")),
    );
    autosave.edit(store, "q1", { title: "Typed offline" });
    autosave.edit(store, "q1", { title: "Typed offline, more" });
    await vi.advanceTimersByTimeAsync(600);

    expect(store.save).toHaveBeenCalledOnce();
    expect(questions.get("q1")?.title).toBe("Saved title");
    expect(store.onError).toHaveBeenCalledOnce();
    expect(statuses.at(-1)).toBe("failed");
  });

  it("drops edits typed while the failing save was in flight", async () => {
    let fail = () => {};
    const { autosave, store, questions } = setup(
      () => new Promise((_, reject) => (fail = () => reject(new Error("500")))),
    );
    autosave.edit(store, "q1", { title: "First" });
    await vi.advanceTimersByTimeAsync(600);
    autosave.edit(store, "q1", { title: "Second" });
    fail();
    await vi.advanceTimersByTimeAsync(600);

    expect(store.save).toHaveBeenCalledOnce();
    expect(questions.get("q1")?.title).toBe("Saved title");
  });

  it("skips a save already chained behind one that fails, so the server keeps the old title", async () => {
    let failFirst = () => {};
    const { autosave, store, questions, statuses } = setup((_, body) =>
      vi.mocked(store.save).mock.calls.length === 1
        ? new Promise((_, reject) => (failFirst = () => reject(new Error("500"))))
        : Promise.resolve({ ...question, ...body } as QuestionOut),
    );
    autosave.edit(store, "q1", { title: "Saved title A" });
    await vi.advanceTimersByTimeAsync(600); // the first PATCH is in flight
    autosave.edit(store, "q1", { title: "Saved title A B" });
    await vi.advanceTimersByTimeAsync(700); // the second is sent, waiting behind the first
    failFirst();
    await vi.advanceTimersByTimeAsync(0);

    expect(store.save).toHaveBeenCalledOnce();
    expect(questions.get("q1")?.title).toBe("Saved title");
    expect(statuses.at(-1)).toBe("failed");

    autosave.edit(store, "q1", { title: "Retyped" });
    await vi.advanceTimersByTimeAsync(600);
    expect(store.save).toHaveBeenLastCalledWith("q1", { title: "Retyped" });
    expect(statuses.at(-1)).toBe("saved");
  });

  it("rolls back to the last successful save and clears the failure on the next success", async () => {
    let attempt = 0;
    const { autosave, store, questions, statuses } = setup(async (_, body) => {
      attempt += 1;
      if (attempt === 2) throw new Error("500");
      return { ...question, ...body } as QuestionOut;
    });
    autosave.edit(store, "q1", { title: "One" });
    await vi.advanceTimersByTimeAsync(600);
    autosave.edit(store, "q1", { title: "Two" });
    await vi.advanceTimersByTimeAsync(600);
    expect(questions.get("q1")?.title).toBe("One");
    expect(statuses.at(-1)).toBe("failed");

    autosave.edit(store, "q1", { title: "Three" });
    await vi.advanceTimersByTimeAsync(600);
    expect(statuses.at(-1)).toBe("saved");
  });
});
