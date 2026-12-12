"use client";

import { useQuery } from "@tanstack/react-query";
import { Globe, Lock } from "lucide-react";
import { useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { formQuery } from "@/lib/api/forms";
import { usePublishForm } from "../api";
import { ShareLink } from "./share-link";

/** The Share tab: publish state and the public link. */
export function SharePanel() {
  const { formId } = useParams<{ formId: string }>();
  const { data: form, error } = useQuery(formQuery(formId));
  const publish = usePublishForm(formId);

  if (error) return <p className="m-auto text-sm text-ink-muted">{error.message}</p>;
  if (!form)
    return <div className="m-auto h-48 w-full max-w-2xl animate-pulse rounded-xl bg-panel" />;

  const live = form.status === "published";
  return (
    <div className="mx-auto w-full max-w-2xl px-6 py-12">
      <h1 className="text-2xl font-semibold tracking-tight">Share your form</h1>
      <p className="mt-1 text-ink-muted">
        Send the link to anyone. They can answer without logging in.
      </p>

      <section className="mt-8 rounded-xl border border-line bg-panel p-6">
        <div className="flex items-center gap-3">
          <span
            className={`grid size-10 place-items-center rounded-full ${live ? "bg-answer/10 text-answer" : "bg-canvas text-ink-muted"}`}
          >
            {live ? <Globe className="size-5" /> : <Lock className="size-5" />}
          </span>
          <div className="flex-1">
            <h2 className="font-semibold">{live ? "Your form is live" : "This form is a draft"}</h2>
            <p className="text-sm text-ink-muted">
              {live
                ? "The link below is accepting responses."
                : "Publish it to turn on the link below."}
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
          <ShareLink url={form.public_url} />
        </div>
      </section>
    </div>
  );
}
