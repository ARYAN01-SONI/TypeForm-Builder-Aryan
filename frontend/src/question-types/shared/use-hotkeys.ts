import { useEffect, useEffectEvent } from "react";

/**
 * Global single-key shortcuts (A/B/C, Y/N, 1–9, Enter) for the live respondent screen.
 * Keys typed into a text field are left alone. Return `true` from the handler to consume.
 */
export function useHotkeys(enabled: boolean, onKey: (event: KeyboardEvent) => boolean) {
  const handle = useEffectEvent((event: KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
    const target = event.target as HTMLElement | null;
    if (target?.isContentEditable || target?.closest("input, textarea, select")) return;
    // Enter/Space on a focused button or link must activate it, not trigger a shortcut.
    if ((event.key === "Enter" || event.key === " ") && target?.closest("button, a")) return;
    if (onKey(event)) event.preventDefault();
  });

  useEffect(() => {
    if (!enabled) return;
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [enabled]);
}
