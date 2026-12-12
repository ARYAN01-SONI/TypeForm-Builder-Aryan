"use client";

import { Copy, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { copyLink } from "@/lib/notify";

export function ShareLink({ url }: { url: string }) {
  return (
    <div className="flex gap-2">
      <Input
        readOnly
        value={url}
        aria-label="Public link"
        onFocus={(e) => e.currentTarget.select()}
        className="font-medium"
      />
      <Button onClick={() => copyLink(url)}>
        <Copy /> Copy
      </Button>
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        aria-label="Open the form in a new tab"
        className="inline-flex size-10 shrink-0 items-center justify-center rounded-md border border-line text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
      >
        <ExternalLink className="size-4" />
      </a>
    </div>
  );
}
