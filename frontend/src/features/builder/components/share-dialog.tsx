"use client";

import { PartyPopper } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { ShareLink } from "./share-link";

export default function ShareDialog({
  open,
  onOpenChange,
  url,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  url: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <div className="mb-4 grid size-11 place-items-center rounded-full bg-answer/10 text-answer">
          <PartyPopper className="size-5" />
        </div>
        <DialogTitle>Your form is live</DialogTitle>
        <DialogDescription>
          Anyone with this link can fill it in, no login needed. Share it anywhere.
        </DialogDescription>
        <div className="mt-5">
          <ShareLink url={url} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
