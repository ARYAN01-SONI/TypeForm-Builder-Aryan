"use client";

import { Check, Copy, ExternalLink, Monitor, RotateCcw, Smartphone, X } from "lucide-react";
import { Component, useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { FormFlow } from "@/features/respondent/components/form-flow";
import { copyLink } from "@/lib/notify";
import { cn } from "@/lib/utils";
import type { FormDetail, PublicForm } from "@/types/api";

class PreviewBoundary extends Component<
  { children: ReactNode; onReset: () => void },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
          <p className="text-base font-semibold text-ink">Preview encountered an issue</p>
          <p className="max-w-md text-xs text-ink-muted">{this.state.error.message}</p>
          <Button
            size="sm"
            onClick={() => {
              this.setState({ error: null });
              this.props.onReset();
            }}
          >
            <RotateCcw className="size-3.5" /> Reload preview
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}

export function LivePreviewModal({
  form,
  open,
  onClose,
  onPublish,
  publishing,
}: {
  form: FormDetail;
  open: boolean;
  onClose: () => void;
  onPublish?: () => void;
  publishing?: boolean;
}) {
  const [mobile, setMobile] = useState(false);
  const [copied, setCopied] = useState(false);
  const [previewKey, setPreviewKey] = useState(0);
  const [lanUrl, setLanUrl] = useState("");

  useEffect(() => {
    if (!open) return;
    const loc = window.location;
    const path = `/to/${form.slug}`;
    if (loc.hostname === "localhost" || loc.hostname === "127.0.0.1") {
      fetch(`${loc.protocol}//${loc.hostname}:8000/api/v1/network-info`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { lan_ip?: string } | null) => {
          if (data?.lan_ip && data.lan_ip !== "127.0.0.1") {
            setLanUrl(`${loc.protocol}//${data.lan_ip}:${loc.port || "3000"}${path}`);
          } else {
            setLanUrl(`${loc.origin}${path}`);
          }
        })
        .catch(() => setLanUrl(`${loc.origin}${path}`));
    } else {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- window is client-only
      setLanUrl(`${loc.origin}${path}`);
    }
  }, [open, form.slug]);

  if (!open) return null;

  const isPublished = form.status === "published";
  const publicPath = `/to/${form.slug}`;
  const publicForm: PublicForm = {
    title: form.title,
    slug: form.slug,
    theme: form.theme,
    settings: form.settings,
    questions: form.questions,
    logic: form.logic,
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Live interactive form preview"
      className="fixed inset-0 z-[100] flex flex-col bg-black/75 backdrop-blur-md"
    >
      {/* Top Preview Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#141418] px-4 py-2.5 text-white sm:px-6">
        <div className="flex items-center gap-3">
          <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold">
            {isPublished ? "Live Preview" : "Draft Preview"}
          </span>
          <span className="max-w-xs truncate text-sm font-medium text-white/90">{form.title}</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPreviewKey((k) => k + 1)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-2.5 text-xs font-medium text-white hover:bg-white/20"
            title="Restart preview from beginning"
          >
            <RotateCcw className="size-3.5" /> Restart
          </button>

          {/* Desktop / Mobile toggle */}
          <div className="flex rounded-lg border border-white/15 bg-white/5 p-0.5">
            <button
              type="button"
              onClick={() => setMobile(false)}
              className={cn(
                "grid size-7 place-items-center rounded-md transition",
                !mobile ? "bg-white text-black" : "text-white/70 hover:text-white",
              )}
              aria-label="Desktop preview"
            >
              <Monitor className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setMobile(true)}
              className={cn(
                "grid size-7 place-items-center rounded-md transition",
                mobile ? "bg-white text-black" : "text-white/70 hover:text-white",
              )}
              aria-label="Mobile preview"
            >
              <Smartphone className="size-3.5" />
            </button>
          </div>

          {isPublished ? (
            <>
              <button
                type="button"
                onClick={() => {
                  copyLink(lanUrl || form.public_url);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 text-xs font-medium text-white hover:bg-white/20"
              >
                {copied ? (
                  <Check className="size-3.5 text-emerald-400" />
                ) : (
                  <Copy className="size-3.5" />
                )}
                {copied ? "Copied" : "Copy Link"}
              </button>
              <a
                href={publicPath}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#0D7A5F] px-3 text-xs font-semibold text-white hover:bg-[#0A644E]"
              >
                Open Public Link <ExternalLink className="size-3.5" />
              </a>
            </>
          ) : (
            onPublish && (
              <Button
                size="sm"
                disabled={publishing}
                onClick={onPublish}
                className="h-8 bg-[#0D7A5F] text-xs text-white hover:bg-[#0A644E]"
              >
                {publishing ? "Publishing…" : "Publish & Get Public Link"}
              </Button>
            )
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="grid size-8 place-items-center rounded-lg border border-white/15 bg-white/10 text-white hover:bg-white/20"
          >
            <X className="size-4" />
          </button>
        </div>
      </div>

      {/* Interactive FormFlow Viewport */}
      <div className="flex flex-1 items-center justify-center overflow-hidden p-2 sm:p-6">
        <div
          className={cn(
            "relative h-full w-full overflow-hidden rounded-2xl border border-white/15 bg-form-bg shadow-2xl transition-all duration-300",
            mobile && "max-w-[390px] rounded-[2.25rem] border-4 border-white/25",
          )}
        >
          <PreviewBoundary onReset={() => setPreviewKey((k) => k + 1)}>
            <FormFlow
              key={`${form.id}-${previewKey}`}
              form={publicForm}
              previewOnly={!isPublished}
              embedded
            />
          </PreviewBoundary>
        </div>
      </div>
    </div>
  );
}
