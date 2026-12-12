"use client";

import { useQuery } from "@tanstack/react-query";
import dynamic from "next/dynamic";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { formQuery } from "@/lib/api/forms";
import { usePublishForm } from "../api";

const ShareDialog = dynamic(() => import("./share-dialog"));

export function PublishControls({ formId }: { formId: string }) {
  const { data: form } = useQuery(formQuery(formId));
  const publish = usePublishForm(formId);
  const [shareOpen, setShareOpen] = useState(false);
  if (!form) return null;

  return (
    <>
      {form.status === "published" ? (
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
