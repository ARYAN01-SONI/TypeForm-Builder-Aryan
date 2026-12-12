import type { LucideIcon } from "lucide-react";

/** Placeholder for features outside the assignment's scope (logic, integrations, …). */
export function ComingSoon({
  icon: Icon,
  title,
  description,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
}) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-6 py-20 text-center">
      <div className="mb-5 grid size-14 place-items-center rounded-2xl bg-panel text-ink shadow-sm ring-1 ring-line">
        <Icon className="size-7" />
      </div>
      <span className="mb-3 rounded-full bg-answer/10 px-2.5 py-0.5 text-xs font-semibold text-answer">
        Coming soon
      </span>
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 text-ink-muted">{description}</p>
    </div>
  );
}
