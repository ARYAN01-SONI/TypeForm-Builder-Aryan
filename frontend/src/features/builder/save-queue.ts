type Send<P> = (patch: P) => Promise<void>;

/**
 * Debounced, per-key autosave (ADR-0006). Edits to one key within `delay` ms are merged into a
 * single save; saves for the same key run one after another, so they reach the server in order.
 * `send` reports its own errors; the queue only tracks whether anything is still unsaved.
 */
export function createSaveQueue<P>({
  delay,
  merge,
  onBusyChange,
}: {
  delay: number;
  merge: (earlier: P, later: P) => P;
  onBusyChange: (busy: boolean) => void;
}) {
  const pending = new Map<
    string,
    { patch: P; send: Send<P>; timer: ReturnType<typeof setTimeout> }
  >();
  const running = new Map<string, Promise<void>>();
  let busy = false;

  const report = () => {
    const now = pending.size > 0 || running.size > 0;
    if (now !== busy) onBusyChange((busy = now));
  };

  const fire = (key: string) => {
    const entry = pending.get(key);
    if (!entry) return;
    clearTimeout(entry.timer);
    pending.delete(key);
    // `send` handles its own failures; catching here only keeps the chain for this key alive.
    const run = (running.get(key) ?? Promise.resolve())
      .then(() => entry.send(entry.patch))
      .catch(() => undefined);
    running.set(key, run);
    void run.finally(() => {
      if (running.get(key) === run) running.delete(key);
      report();
    });
    report();
  };

  return {
    queue(key: string, patch: P, send: Send<P>) {
      const previous = pending.get(key);
      if (previous) clearTimeout(previous.timer);
      pending.set(key, {
        patch: previous ? merge(previous.patch, patch) : patch,
        send,
        timer: setTimeout(() => fire(key), delay),
      });
      report();
    },
    /** Drop unsent edits, e.g. for a question that is being deleted. */
    discard(key: string) {
      clearTimeout(pending.get(key)?.timer);
      pending.delete(key);
      report();
    },
    /** Send everything now and wait until every save has settled. */
    async flush() {
      [...pending.keys()].forEach(fire);
      await Promise.all(running.values());
    },
    get busy() {
      return busy;
    },
  };
}
