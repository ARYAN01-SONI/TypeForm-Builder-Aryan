"use client";

import { Crown, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ProBadge({ label = "PRO" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#5F259F] to-[#9333EA] px-2 py-0.5 text-[10px] font-bold tracking-wide text-white shadow-2xs">
      <Crown className="size-2.5" /> {label}
    </span>
  );
}

export function ProLockBanner({
  title,
  description,
  onUpgrade,
}: {
  title: string;
  description: string;
  onUpgrade: () => void;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#5F259F]/25 bg-gradient-to-r from-[#F7F2FF] to-white p-4">
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#5F259F] text-white">
          <Lock className="size-4" />
        </span>
        <div>
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold text-[#191919]">{title}</p>
            <ProBadge />
          </div>
          <p className="mt-0.5 text-xs text-[#525252]">{description}</p>
        </div>
      </div>
      <Button
        size="sm"
        onClick={onUpgrade}
        className="rounded-xl bg-[#5F259F] text-xs font-semibold text-white hover:bg-[#4B1D80]"
      >
        Unlock via PhonePe / Paytm
      </Button>
    </div>
  );
}
