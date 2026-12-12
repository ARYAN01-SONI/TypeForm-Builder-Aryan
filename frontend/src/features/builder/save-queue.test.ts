import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSaveQueue } from "./save-queue";

type Patch = Record<string, unknown>;

function setup() {
  const busy = vi.fn();
  const queue = createSaveQueue<Patch>({
    delay: 600,
    merge: (a, b) => ({ ...a, ...b }),
    onBusyChange: busy,
  });
  return { queue, busy };
}

describe("createSaveQueue", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("debounces and merges edits to the same key into one save", async () => {
    const { queue } = setup();
    const send = vi.fn(async () => {});
    queue.queue("q1", { title: "H" }, send);
    await vi.advanceTimersByTimeAsync(500);
    queue.queue("q1", { title: "Hi" }, send);
    queue.queue("q1", { required: true }, send);
    await vi.advanceTimersByTimeAsync(599);
    expect(send).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(send).toHaveBeenCalledExactlyOnceWith({ title: "Hi", required: true });
  });

  it("saves different keys independently", async () => {
    const { queue } = setup();
    const send = vi.fn(async () => {});
    queue.queue("q1", { title: "A" }, send);
    queue.queue("q2", { title: "B" }, send);
    await vi.advanceTimersByTimeAsync(600);
    expect(send.mock.calls).toEqual([[{ title: "A" }], [{ title: "B" }]]);
  });

  it("runs saves for one key in order, even when the first is slow", async () => {
    const { queue } = setup();
    const order: string[] = [];
    let finishFirst = () => {};
    queue.queue(
      "q1",
      { title: "first" },
      () => new Promise<void>((resolve) => (finishFirst = () => (order.push("first"), resolve()))),
    );
    await vi.advanceTimersByTimeAsync(600);
    const second = vi.fn(async () => void order.push("second"));
    queue.queue("q1", { title: "second" }, second);
    await vi.advanceTimersByTimeAsync(600);
    expect(second).not.toHaveBeenCalled();
    finishFirst();
    await vi.advanceTimersByTimeAsync(0);
    expect(order).toEqual(["first", "second"]);
  });

  it("flush sends pending edits at once and waits for them", async () => {
    const { queue, busy } = setup();
    let saved = false;
    queue.queue("q1", { title: "A" }, async () => {
      await Promise.resolve();
      saved = true;
    });
    expect(queue.busy).toBe(true);
    await queue.flush();
    expect(saved).toBe(true);
    expect(queue.busy).toBe(false);
    expect(busy.mock.calls).toEqual([[true], [false]]);
  });

  it("keeps going after a failed save and can discard unsent edits", async () => {
    const { queue } = setup();
    queue.queue("q1", { title: "A" }, () => Promise.reject(new Error("boom")));
    await vi.advanceTimersByTimeAsync(600);
    const send = vi.fn(async () => {});
    queue.queue("q1", { title: "B" }, send);
    await queue.flush();
    expect(send).toHaveBeenCalledOnce();

    queue.queue("q1", { title: "C" }, send);
    queue.discard("q1");
    await vi.advanceTimersByTimeAsync(600);
    expect(send).toHaveBeenCalledOnce();
    expect(queue.busy).toBe(false);
  });
});
