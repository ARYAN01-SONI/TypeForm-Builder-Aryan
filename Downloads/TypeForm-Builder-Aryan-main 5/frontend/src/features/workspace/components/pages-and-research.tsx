"use client";

import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Compass,
  Copy,
  ExternalLink,
  Eye,
  FlaskConical,
  Globe,
  LayoutGrid,
  Plus,
  Sparkles,
  Trash2,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { FormListItem } from "@/types/api";

interface HubPage {
  id: string;
  title: string;
  subtitle: string;
  slug: string;
  accent: string;
  published: boolean;
  linkedFormId: string;
  visits: number;
}

interface ResearchStudy {
  id: string;
  title: string;
  goal: string;
  status: "Active" | "Recruiting" | "Synthesizing";
  targetParticipants: number;
  currentParticipants: number;
  prompt: string;
}

const DEFAULT_PAGES: HubPage[] = [
  {
    id: "page-welcome",
    title: "Customer Feedback Hub",
    subtitle: "Share your thoughts, feature requests, and product rating in under 60 seconds.",
    slug: "feedback-hub",
    accent: "#7C3AED",
    published: true,
    linkedFormId: "",
    visits: 142,
  },
  {
    id: "page-beta",
    title: "Early Access & Waitlist Page",
    subtitle: "Join our next cohort and unlock AI workflows for your team.",
    slug: "early-access",
    accent: "#0445AF",
    published: false,
    linkedFormId: "",
    visits: 38,
  },
];

const DEFAULT_STUDIES: ResearchStudy[] = [
  {
    id: "study-1",
    title: "Onboarding Drop-off Usability Study",
    goal: "Identify friction in first-time form creation & theme customization.",
    status: "Active",
    targetParticipants: 25,
    currentParticipants: 18,
    prompt: "Usability test for onboarding flow with task rating and friction questions",
  },
  {
    id: "study-2",
    title: "Q4 Customer Discovery & Pricing Pulse",
    goal: "Validate willingness-to-pay for AI branching and team workspaces.",
    status: "Recruiting",
    targetParticipants: 40,
    currentParticipants: 12,
    prompt: "Research participant screening & pricing willingness study",
  },
  {
    id: "study-3",
    title: "Post-Launch NPS & Feature Priority",
    goal: "Rank top 5 requested integrations across power users.",
    status: "Synthesizing",
    targetParticipants: 50,
    currentParticipants: 50,
    prompt: "Post-launch NPS survey and feature prioritization study",
  },
];

export function PagesTab({
  userEmail,
  forms,
}: {
  userEmail: string;
  forms: FormListItem[] | undefined;
}) {
  const storageKey = `formflow-pages-${userEmail}`;
  const [pages, setPages] = useState<HubPage[]>(DEFAULT_PAGES);
  const [createOpen, setCreateOpen] = useState(false);
  const [previewPage, setPreviewPage] = useState<HubPage | null>(null);

  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [accent, setAccent] = useState("#7C3AED");
  const [linkedFormId, setLinkedFormId] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) setPages(JSON.parse(saved) as HubPage[]);
    } catch {
      // ignore
    }
  }, [storageKey]);

  const savePages = (next: HubPage[]) => {
    setPages(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const slug = title
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const nextPage: HubPage = {
      id: `page-${Date.now()}`,
      title: title.trim(),
      subtitle: subtitle.trim() || "Fill out our interactive form below.",
      slug: slug || `page-${Date.now()}`,
      accent,
      published: true,
      linkedFormId: linkedFormId || forms?.[0]?.id || "",
      visits: 1,
    };
    savePages([nextPage, ...pages]);
    setTitle("");
    setSubtitle("");
    setCreateOpen(false);
    toast.success(`Page "${nextPage.title}" created`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E5E5] bg-white p-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7C3AED]">
            <LayoutGrid className="size-3.5" /> Formflow Pages
          </span>
          <h2 className="mt-1 text-xl font-semibold">Branded Landing &amp; Form Hubs</h2>
          <p className="mt-1 text-xs text-[#737373]">
            Turn any form into a standalone micro-site with a custom headline, brand color, and
            shareable link.
          </p>
        </div>
        <Button
          onClick={() => setCreateOpen(true)}
          className="h-9 rounded-lg bg-[#262627] px-4 text-xs font-semibold text-white hover:bg-[#3A3A3C]"
        >
          <Plus className="size-3.5" /> New page
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {pages.map((p) => {
          const linkedForm = forms?.find((f) => f.id === p.linkedFormId) ?? forms?.[0];
          return (
            <div
              key={p.id}
              className="flex flex-col justify-between rounded-2xl border border-[#E5E5E5] bg-white p-5 transition hover:border-[#191919]/25"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      style={{ backgroundColor: p.accent }}
                      className="grid size-8 place-items-center rounded-lg text-white"
                    >
                      <Globe className="size-4" />
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold">{p.title}</h3>
                      <p className="text-[11px] text-[#737373]">/{p.slug} · {p.visits} visits</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      savePages(
                        pages.map((x) =>
                          x.id === p.id ? { ...x, published: !x.published } : x,
                        ),
                      );
                      toast.success(p.published ? "Moved to draft" : "Page published");
                    }}
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition",
                      p.published
                        ? "bg-emerald-500/12 text-emerald-700"
                        : "bg-[#F2F2F2] text-[#737373]",
                    )}
                  >
                    {p.published ? "Live" : "Draft"}
                  </button>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-[#525252]">{p.subtitle}</p>
                {linkedForm && (
                  <p className="mt-2 text-[11px] text-[#737373]">
                    Connected form: <strong className="text-[#191919]">{linkedForm.title}</strong>
                  </p>
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#F2F2F2] pt-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewPage(p)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E5E5E5] px-2.5 py-1.5 text-xs font-medium hover:bg-[#F5F5F5]"
                  >
                    <Eye className="size-3.5" /> Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const url = linkedForm?.public_url || `${window.location.origin}/to/feedback`;
                      void navigator.clipboard.writeText(url);
                      toast.success("Page link copied!");
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E5E5E5] px-2.5 py-1.5 text-xs font-medium hover:bg-[#F5F5F5]"
                  >
                    <Copy className="size-3.5" /> Copy link
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    savePages(pages.filter((x) => x.id !== p.id));
                    toast.success("Page deleted");
                  }}
                  aria-label="Delete page"
                  className="grid size-7 place-items-center rounded-md text-[#737373] hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Create Page Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleCreate}
            className="relative w-full max-w-md rounded-2xl border border-[#E5E5E5] bg-white p-6 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="absolute top-4 right-4 grid size-8 place-items-center rounded-full text-[#737373] hover:bg-[#F5F5F5]"
            >
              <X className="size-4" />
            </button>
            <h3 className="text-lg font-semibold">Create landing page</h3>
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium">Page title *</label>
                <Input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Product Launch Hub"
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Subtitle</label>
                <Input
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="Short welcome message for visitors"
                  className="h-9 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium">Brand accent</label>
                  <input
                    type="color"
                    value={accent}
                    onChange={(e) => setAccent(e.target.value)}
                    className="h-9 w-full cursor-pointer rounded-md border border-[#E5E5E5] p-1"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium">Attach form</label>
                  <select
                    value={linkedFormId}
                    onChange={(e) => setLinkedFormId(e.target.value)}
                    className="h-9 w-full rounded-md border border-[#E5E5E5] bg-white px-2 text-xs outline-none"
                  >
                    <option value="">Default form</option>
                    {forms?.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-[#262627] text-white">
                Create page
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Live Page Preview Modal */}
      {previewPage && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-xl overflow-hidden rounded-3xl border border-[#E5E5E5] bg-white shadow-2xl">
            <div
              style={{ backgroundColor: previewPage.accent }}
              className="px-6 py-10 text-center text-white"
            >
              <button
                type="button"
                onClick={() => setPreviewPage(null)}
                className="absolute top-4 right-4 grid size-8 place-items-center rounded-full bg-black/20 text-white hover:bg-black/35"
              >
                <X className="size-4" />
              </button>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1 text-[11px] font-medium">
                <Sparkles className="size-3" /> /{previewPage.slug}
              </span>
              <h3 className="mt-3 text-2xl font-semibold">{previewPage.title}</h3>
              <p className="mx-auto mt-2 max-w-md text-xs text-white/85">{previewPage.subtitle}</p>
            </div>
            <div className="p-6 text-center">
              <p className="text-xs text-[#737373]">
                Visitors clicking below launch your conversational form directly.
              </p>
              <div className="mt-4 flex justify-center gap-3">
                <Link
                  href={
                    previewPage.linkedFormId
                      ? `/forms/${previewPage.linkedFormId}/create`
                      : "/to/feedback"
                  }
                  style={{ backgroundColor: previewPage.accent }}
                  className="inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold text-white"
                >
                  Open linked form <ExternalLink className="size-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function ResearchFlowTab({
  userEmail,
  forms,
  onCreateStudyForm,
  busy,
}: {
  userEmail: string;
  forms: FormListItem[] | undefined;
  onCreateStudyForm: (prompt: string) => void;
  busy: boolean;
}) {
  const storageKey = `formflow-research-${userEmail}`;
  const [studies, setStudies] = useState<ResearchStudy[]>(DEFAULT_STUDIES);
  const [modalOpen, setModalOpen] = useState(false);
  const [studyTitle, setStudyTitle] = useState("");
  const [studyGoal, setStudyGoal] = useState("");
  const [targetCount, setTargetCount] = useState("25");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) setStudies(JSON.parse(saved) as ResearchStudy[]);
    } catch {
      // ignore
    }
  }, [storageKey]);

  const saveStudies = (next: ResearchStudy[]) => {
    setStudies(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const totalResponses = forms?.reduce((s, f) => s + (f.response_count ?? 0), 0) ?? 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E5E5] bg-white p-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
            <Compass className="size-3.5" /> Research Flow
          </span>
          <h2 className="mt-1 text-xl font-semibold">User Research &amp; Study Pipeline</h2>
          <p className="mt-1 text-xs text-[#737373]">
            Run participant screeners, usability tests, and synthesize findings from live form
            responses.
          </p>
        </div>
        <Button
          onClick={() => setModalOpen(true)}
          className="h-9 rounded-lg bg-[#262627] px-4 text-xs font-semibold text-white hover:bg-[#3A3A3C]"
        >
          <Plus className="size-3.5" /> New study
        </Button>
      </div>

      {/* Live Metrics Strip */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E5E5E5] bg-white p-4">
          <p className="flex items-center gap-1.5 text-xs text-[#737373]">
            <FlaskConical className="size-3.5 text-[#7C3AED]" /> Active Studies
          </p>
          <p className="mt-1 text-2xl font-bold">{studies.length}</p>
        </div>
        <div className="rounded-2xl border border-[#E5E5E5] bg-white p-4">
          <p className="flex items-center gap-1.5 text-xs text-[#737373]">
            <Users className="size-3.5 text-[#0445AF]" /> Workspace Responses
          </p>
          <p className="mt-1 text-2xl font-bold">{totalResponses}</p>
        </div>
        <div className="rounded-2xl border border-[#E5E5E5] bg-white p-4">
          <p className="flex items-center gap-1.5 text-xs text-[#737373]">
            <CheckCircle2 className="size-3.5 text-emerald-600" /> Ready to Synthesize
          </p>
          <p className="mt-1 text-2xl font-bold">
            {studies.filter((s) => s.status === "Synthesizing").length}
          </p>
        </div>
      </div>

      {/* Studies List */}
      <div className="space-y-3">
        {studies.map((study) => {
          const pct = Math.min(
            100,
            Math.round((study.currentParticipants / Math.max(1, study.targetParticipants)) * 100),
          );
          return (
            <div
              key={study.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E5E5E5] bg-white p-5 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold">{study.title}</h3>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-[10px] font-semibold",
                      study.status === "Active"
                        ? "bg-emerald-500/12 text-emerald-700"
                        : study.status === "Recruiting"
                          ? "bg-amber-500/12 text-amber-700"
                          : "bg-violet-500/12 text-violet-700",
                    )}
                  >
                    {study.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#525252]">{study.goal}</p>
                <div className="mt-3 flex items-center gap-3">
                  <div className="h-1.5 w-44 overflow-hidden rounded-full bg-[#EFEFEF]">
                    <div
                      style={{ width: `${pct}%` }}
                      className="h-full rounded-full bg-[#262627] transition-all"
                    />
                  </div>
                  <span className="text-[11px] font-medium text-[#737373]">
                    {study.currentParticipants}/{study.targetParticipants} participants ({pct}%)
                  </span>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onCreateStudyForm(study.prompt)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5E5] bg-[#FAFAFA] px-3 py-2 text-xs font-semibold text-[#191919] transition hover:bg-[#F0F0F0] disabled:opacity-50"
                >
                  <ClipboardList className="size-3.5" />
                  Launch study form
                  <ArrowRight className="size-3" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Study Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!studyTitle.trim()) return;
              const next: ResearchStudy = {
                id: `study-${Date.now()}`,
                title: studyTitle.trim(),
                goal: studyGoal.trim() || "Collect qualitative and quantitative user insights.",
                status: "Recruiting",
                targetParticipants: Math.max(5, Number(targetCount) || 25),
                currentParticipants: 0,
                prompt: `Research study: ${studyTitle.trim()}`,
              };
              saveStudies([next, ...studies]);
              setStudyTitle("");
              setStudyGoal("");
              setModalOpen(false);
              toast.success("Research study added");
            }}
            className="relative w-full max-w-md rounded-2xl border border-[#E5E5E5] bg-white p-6 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="absolute top-4 right-4 grid size-8 place-items-center rounded-full text-[#737373] hover:bg-[#F5F5F5]"
            >
              <X className="size-4" />
            </button>
            <h3 className="text-lg font-semibold">Create research study</h3>
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium">Study name *</label>
                <Input
                  required
                  value={studyTitle}
                  onChange={(e) => setStudyTitle(e.target.value)}
                  placeholder="e.g. Checkout UX Interview"
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Research goal</label>
                <Input
                  value={studyGoal}
                  onChange={(e) => setStudyGoal(e.target.value)}
                  placeholder="What decision will this study inform?"
                  className="h-9 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">Target participants</label>
                <Input
                  type="number"
                  min={5}
                  value={targetCount}
                  onChange={(e) => setTargetCount(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-[#262627] text-white">
                Create study
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
