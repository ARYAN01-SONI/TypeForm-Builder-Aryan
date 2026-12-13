"use client";

import { useQuery } from "@tanstack/react-query";
import { BookmarkCheck, ExternalLink, Eye, FileDown } from "lucide-react";
import { toast } from "sonner";
import { exportFormAsPdf } from "@/lib/export-form-pdf";
import dynamic from "next/dynamic";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { formQuery } from "@/lib/api/forms";
import { usePublishForm } from "../api";
import { LivePreviewModal } from "./live-preview-modal";

const ShareDialog = dynamic(() => import("./share-dialog"));

export function PublishControls({ formId }: { formId: string }) {
  const { data: form } = useQuery(formQuery(formId));
  const publish = usePublishForm(formId);
  const [shareOpen, setShareOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  if (!form) return null;
  const live = form.status === "published";

  return (
    <>
      <Button
        variant="secondary"
        size="sm"
        onClick={() => {
          exportFormAsPdf(form);
          toast.success("PDF print view opened — choose Save as PDF!");
        }}
        className="gap-1.5"
        title="Download form as PDF"
      >
        <FileDown className="size-4" /> <span className="hidden sm:inline">PDF</span>
      </Button>

      {!live && (
        <Button
          variant="secondary"
          size="sm"
          disabled={publish.isPending}
          onClick={() =>
            publish.mutate(false, {
              onSuccess: () =>
                toast.success("Draft saved! You can find it anytime in your Workspace."),
            })
          }
          className="gap-1.5"
        >
          <BookmarkCheck className="size-4" /> <span className="hidden sm:inline">Save Draft</span>
        </Button>
      )}

      <Button
        variant="secondary"
        size="sm"
        onClick={() => setPreviewOpen(true)}
        className="gap-1.5"
      >
        <Eye className="size-4" /> Preview
      </Button>

      {live ? (
        <>
          <a
            href={`/to/${form.slug}`}
            target="_blank"
            rel="noreferrer"
            className="hidden h-8 items-center gap-1.5 rounded-md border border-emerald-600/30 bg-emerald-500/10 px-2.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-500/20 sm:inline-flex"
            title="Open live public form in new tab"
          >
            Open Live <ExternalLink className="size-3.5" />
          </a>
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

      <LivePreviewModal
        form={form}
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        onPublish={() => publish.mutate(true)}
        publishing={publish.isPending}
      />

      {shareOpen && <ShareDialog open onOpenChange={setShareOpen} url={form.public_url} />}
    </>
  );
}
