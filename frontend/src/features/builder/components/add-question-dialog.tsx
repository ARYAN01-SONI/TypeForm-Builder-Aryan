"use client";

import { CreditCard, Search, Upload, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { SoonBadge } from "@/components/common/soon-badge";
import { TypeBadge } from "@/components/common/type-badge";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { getQuestionType } from "@/question-types/registry";
import type { QuestionType } from "@/types/api";

const GROUPS: {
  label: string;
  types: QuestionType[];
  comingSoon?: { label: string; icon: LucideIcon }[];
}[] = [
  { label: "Contact info", types: ["email"] },
  { label: "Text", types: ["short_text", "long_text"] },
  { label: "Choice", types: ["multiple_choice", "dropdown", "yes_no"] },
  { label: "Rating & ranking", types: ["rating"] },
  {
    label: "Other",
    types: ["number"],
    comingSoon: [
      { label: "Payment", icon: CreditCard },
      { label: "File upload", icon: Upload },
    ],
  },
];

const tileClass = "flex w-full items-center gap-3 rounded-md px-2 py-2 text-left text-sm";

export default function AddQuestionDialog({
  open,
  onOpenChange,
  onPick,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPick: (type: QuestionType) => void;
}) {
  const [search, setSearch] = useState("");
  const needle = search.trim().toLowerCase();
  const matches = (label: string) => label.toLowerCase().includes(needle);
  const groups = GROUPS.map((group) => ({
    ...group,
    // Colour-coded like Typeform's categories: the colour of the group's types.
    color: getQuestionType(group.types[0]!).color,
    types: group.types.filter((type) => matches(getQuestionType(type).label)),
    comingSoon: group.comingSoon?.filter((item) => matches(item.label)) ?? [],
  })).filter((group) => group.types.length || group.comingSoon.length);

  const pick = (type: QuestionType) => {
    onPick(type);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl p-0">
        <div className="border-b border-line px-6 py-4">
          <DialogTitle>Add form elements</DialogTitle>
          <DialogDescription className="mt-0.5">
            The new question is added after the selected one.
          </DialogDescription>
          <div className="relative mt-4 max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-subtle" />
            <Input
              autoFocus
              type="search"
              aria-label="Search form elements"
              placeholder="Search form elements"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                const first = groups.flatMap((g) => g.types)[0];
                if (e.key === "Enter" && first) pick(first);
              }}
              className="pl-9"
            />
          </div>
        </div>
        <div className="grid min-h-72 grid-cols-5 gap-4 p-6">
          {groups.map((group) => (
            <section key={group.label}>
              <h3
                style={{ borderColor: group.color }}
                className="mb-2 border-t-4 px-2 pt-2 text-xs font-semibold text-ink-muted"
              >
                {group.label}
              </h3>
              <ul>
                {group.types.map((type) => (
                  <li key={type}>
                    <button
                      type="button"
                      onClick={() => pick(type)}
                      className={`${tileClass} transition-colors outline-none hover:bg-canvas focus-visible:bg-canvas`}
                    >
                      <TypeBadge type={type} />
                      {getQuestionType(type).label}
                    </button>
                  </li>
                ))}
                {group.comingSoon.map(({ label, icon: Icon }) => (
                  <li key={label}>
                    <div
                      aria-disabled
                      className={`${tileClass} cursor-not-allowed text-ink-subtle`}
                    >
                      <span className="grid size-6 place-items-center rounded bg-canvas">
                        <Icon className="size-3.5" aria-hidden />
                      </span>
                      <span className="flex flex-col items-start gap-0.5">
                        {label}
                        <SoonBadge />
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {groups.length === 0 && (
            <p className="col-span-5 py-10 text-center text-sm text-ink-muted">
              No form elements match “{search.trim()}”.
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
