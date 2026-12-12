"use client";

import { CreditCard, Upload, type LucideIcon } from "lucide-react";
import { SoonBadge } from "@/components/common/soon-badge";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { getQuestionType } from "@/question-types/registry";
import type { QuestionType } from "@/types/api";
import { TypeBadge } from "./type-badge";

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
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl p-0">
        <div className="border-b border-line px-6 py-4">
          <DialogTitle>Add form elements</DialogTitle>
          <DialogDescription className="mt-0.5">
            The new question is added after the selected one.
          </DialogDescription>
        </div>
        <div className="grid grid-cols-3 gap-x-6 gap-y-5 p-6">
          {GROUPS.map((group) => (
            <section key={group.label}>
              <h3 className="mb-1.5 px-2 text-xs font-semibold text-ink-subtle">{group.label}</h3>
              <ul>
                {group.types.map((type) => (
                  <li key={type}>
                    <button
                      type="button"
                      onClick={() => {
                        onPick(type);
                        onOpenChange(false);
                      }}
                      className={`${tileClass} transition-colors outline-none hover:bg-canvas focus-visible:bg-canvas`}
                    >
                      <TypeBadge type={type} />
                      {getQuestionType(type).label}
                    </button>
                  </li>
                ))}
                {group.comingSoon?.map(({ label, icon: Icon }) => (
                  <li key={label}>
                    <div
                      aria-disabled
                      className={`${tileClass} cursor-not-allowed text-ink-subtle`}
                    >
                      <span className="grid size-6 place-items-center rounded bg-canvas">
                        <Icon className="size-3.5" aria-hidden />
                      </span>
                      {label}
                      <SoonBadge />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
