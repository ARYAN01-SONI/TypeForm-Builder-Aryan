import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export const fieldClass =
  "w-full rounded-md border border-line bg-panel px-3 text-sm text-ink placeholder:text-ink-subtle outline-none transition-colors focus:border-ink-muted focus:ring-2 focus:ring-answer/15 disabled:opacity-50";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(fieldClass, "h-10", className)} {...props} />;
}
