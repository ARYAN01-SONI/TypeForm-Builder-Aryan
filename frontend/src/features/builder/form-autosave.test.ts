import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SaveStatus } from "./autosave";
import { createFormAutosave, type FormLook, type FormStore } from "./form-autosave";

const saved: FormLook = { theme: { font: "lora" }, settings: {} };

function setup(save: FormStore["save"]) {
  let look = saved;
  const statuses: SaveStatus[] = [];
  const store: FormStore = {
    read: () => look,
    write: (_, next) => void (look = next),
    save: vi.fn(save),
    onError: vi.fn(),
  };
  const autosave = createFormAutosave({ delay: 600, onStatus: (s) => statuses.push(s) });
  return { autosave, store, statuses, look: () => look };
}

describe("createFormAutosave", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("applies at once and sends one merged PATCH", async () => {
    const { autosave, store, look } = setup(async (_, body) => ({ ...saved, ...body }) as FormLook);
    autosave.edit(store, "f", { theme: { font: "nunito" } });
    autosave.edit(store, "f", { theme: { answer_color: "#123456" } });
    expect(look().theme).toEqual({ font: "nunito", answer_color: "#123456" });
    await vi.runAllTimersAsync();
    expect(store.save).toHaveBeenCalledOnce();
    expect(store.save).toHaveBeenCalledWith("f", {
      theme: { font: "nunito", answer_color: "#123456" },
    });
  });

  it("rolls back on failure and skips a save chained behind it", async () => {
    let fail = true;
    const { autosave, store, statuses, look } = setup(async () => {
      if (fail) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
        throw new Error("422");
      }
      return saved;
    });
    autosave.edit(store, "f", { theme: { font: "nunito" } });
    await vi.advanceTimersByTimeAsync(600); // first save is in flight
    autosave.edit(store, "f", { theme: { answer_color: "#123456" } });
    await vi.advanceTimersByTimeAsync(600); // second save is chained behind it
    fail = false;
    await vi.runAllTimersAsync();

    expect(store.save).toHaveBeenCalledOnce();
    expect(look()).toEqual(saved);
    expect(store.onError).toHaveBeenCalledOnce();
    expect(statuses.at(-1)).toBe("failed");

    autosave.edit(store, "f", { theme: { font: "inter" } });
    await vi.runAllTimersAsync();
    expect(store.save).toHaveBeenCalledTimes(2);
    expect(statuses.at(-1)).toBe("saved");
  });
});
