"use client";

import { useQuery } from "@tanstack/react-query";
import { Check, Code2, Copy, Download, Globe, Lock, QrCode } from "lucide-react";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { QrCodeSvg } from "@/components/common/qr-code";
import { Button } from "@/components/ui/button";
import { formQuery } from "@/lib/api/forms";
import { usePublishForm } from "../api";
import { ShareLink } from "./share-link";

function resolvePublicPath(publicUrl: string | undefined, slug: string): string {
  if (!publicUrl) return `/to/${slug}`;
  if (publicUrl.startsWith("http")) {
    try {
      return new URL(publicUrl).pathname;
    } catch {
      return `/to/${slug}`;
    }
  }
  return publicUrl;
}

/** The Share tab: publish state, public link, downloadable QR code, and embed snippet. */
export function SharePanel() {
  const { formId } = useParams<{ formId: string }>();
  const { data: form, error } = useQuery(formQuery(formId));
  const publish = usePublishForm(formId);
  const [copiedEmbed, setCopiedEmbed] = useState(false);
  const [origin, setOrigin] = useState("");
  const [lanOrigin, setLanOrigin] = useState("");

  useEffect(() => {
    const loc = window.location;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- window is client-only
    setOrigin(loc.origin);
    if (loc.hostname === "localhost" || loc.hostname === "127.0.0.1") {
      fetch(`${loc.protocol}//${loc.hostname}:8000/api/v1/network-info`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { lan_ip?: string } | null) => {
          if (data?.lan_ip && data.lan_ip !== "127.0.0.1") {
            setLanOrigin(`${loc.protocol}//${data.lan_ip}:${loc.port || "3000"}`);
          }
        })
        .catch(() => {});
    }
  }, []);

  if (error) return <p className="m-auto text-sm text-ink-muted">{error.message}</p>;
  if (!form)
    return <div className="m-auto h-48 w-full max-w-2xl animate-pulse rounded-xl bg-panel" />;

  const live = form.status === "published";
  const publicPath = resolvePublicPath(form.public_url, form.slug);
  const phoneBase = lanOrigin || origin;
  const absoluteUrl = phoneBase ? `${phoneBase}${publicPath}` : form.public_url || "";
  const embedCode = `<iframe src="${absoluteUrl}" width="100%" height="620" style="border:0;border-radius:16px;" allow="microphone"></iframe>`;

  const downloadSvg = () => {
    const el = document.getElementById("formflow-share-qr");
    if (!el) return;
    const blob = new Blob([el.outerHTML], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${form.title.toLowerCase().replace(/\s+/g, "-") || "form"}-qr.svg`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("QR code SVG downloaded");
  };

  const copyEmbed = () => {
    void navigator.clipboard?.writeText(embedCode);
    setCopiedEmbed(true);
    toast.success("Embed code copied");
    setTimeout(() => setCopiedEmbed(false), 1600);
  };

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-3xl space-y-6 px-6 py-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Share your form</h1>
          <p className="mt-1 text-ink-muted">
            Share via link, scan the instant QR code, or embed directly on your website.
          </p>
        </div>

        <section className="rounded-2xl border border-line bg-panel p-6 shadow-xs">
          <div className="flex items-center gap-3">
            <span
              className={`grid size-10 place-items-center rounded-full ${live ? "bg-answer/10 text-answer" : "bg-canvas text-ink-muted"}`}
            >
              {live ? <Globe className="size-5" /> : <Lock className="size-5" />}
            </span>
            <div className="flex-1">
              <h2 className="font-semibold">
                {live ? "Your form is live" : "This form is a draft"}
              </h2>
              <p className="text-sm text-ink-muted">
                {live
                  ? "The link and QR code below are accepting responses."
                  : "Publish it to activate the link and QR code below."}
              </p>
            </div>
            {!live && (
              <Button disabled={publish.isPending} onClick={() => publish.mutate(true)}>
                {publish.isPending ? "Publishing…" : "Publish"}
              </Button>
            )}
          </div>
          <div
            className={`mt-5 ${live ? "" : "pointer-events-none opacity-50"}`}
            aria-disabled={!live}
          >
            <ShareLink url={absoluteUrl || form.public_url} />
          </div>
        </section>

        <div className="grid gap-6 md:grid-cols-2">
          {/* QR Code Card */}
          <section className="flex flex-col justify-between rounded-2xl border border-line bg-panel p-6 shadow-xs">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                <QrCode className="size-4 text-answer" /> Instant QR Code
              </div>
              <p className="mt-1 text-xs text-ink-muted">
                Print on flyers, slides, or event booths so respondents can scan and answer.
              </p>
            </div>
            <div className="my-5 flex justify-center">
              <QrCodeSvg id="formflow-share-qr" value={absoluteUrl} size={172} />
            </div>
            <Button variant="secondary" size="sm" onClick={downloadSvg} className="w-full gap-2">
              <Download className="size-4" /> Download QR (SVG)
            </Button>
          </section>

          {/* Website Embed Card */}
          <section className="flex flex-col justify-between rounded-2xl border border-line bg-panel p-6 shadow-xs">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                <Code2 className="size-4 text-answer" /> Embed on your site
              </div>
              <p className="mt-1 text-xs text-ink-muted">
                Paste this responsive iframe into Webflow, Framer, Notion, or React.
              </p>
              <pre className="mt-4 overflow-x-auto rounded-xl bg-ink p-3.5 text-[11px] leading-relaxed text-white/90">
                {embedCode}
              </pre>
            </div>
            <Button variant="secondary" size="sm" onClick={copyEmbed} className="mt-4 w-full gap-2">
              {copiedEmbed ? (
                <Check className="size-4 text-emerald-600" />
              ) : (
                <Copy className="size-4" />
              )}
              {copiedEmbed ? "Copied embed code" : "Copy embed snippet"}
            </Button>
          </section>
        </div>
      </div>
    </div>
  );
}
