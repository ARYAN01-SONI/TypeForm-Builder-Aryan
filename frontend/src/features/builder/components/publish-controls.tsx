"use client";

import { useQuery } from "@tanstack/react-query";
import { Eye } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { formQuery } from "@/lib/api/forms";
import { usePublishForm } from "../api";

const ShareDialog = dynamic(() => import("./share-dialog"));

export function PublishControls({ formId }: { formId: string }) {
  const { data: form } = useQuery(formQuery(formId));
  const publish = usePublishForm(formId);
  const [shareOpen, setShareOpen] = useState(false);
  if (!form) return null;
  const live = form.status === "published";

  return (
    <>
      {live ? (
        <a
          href={form.public_url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line px-3 text-sm font-medium text-ink transition-colors hover:bg-canvas"
        >
          <Eye className="size-4" /> Preview
        </a>
      ) : (
        <Tooltip content="Publish to preview" side="bottom">
          {/* A disabled button gets no pointer events, so the wrapper shows the tooltip. */}
          <span
            tabIndex={0}
            className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-answer/40"
          >
            <Button variant="secondary" size="sm" disabled>
              <Eye /> Preview
            </Button>
          </span>
        </Tooltip>
      )}
      {live ? (
        <>
          <Button
            variant="ghost"
            size="sm"
            disabled={publish.isPending}
            onClick={() => publish.mutate(false)}
          >
            Unpublish
          </Button>
          <Button size="sm" onClick={() => setShareOpen(true)}>
            Share
          </Button>
        </>
      ) : (
        <Button
          size="sm"
          disabled={publish.isPending}
          onClick={() => publish.mutate(true, { onSuccess: () => setShareOpen(true) })}
        >
          {publish.isPending ? "Publishing…" : "Publish"}
        </Button>
      )}
      {shareOpen && <ShareDialog open onOpenChange={setShareOpen} url={form.public_url} />}
    </>
  );
}
