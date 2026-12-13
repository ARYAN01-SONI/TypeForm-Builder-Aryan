"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  Briefcase,
  CalendarCheck,
  FilePlus2,
  MessageSquareHeart,
  Rocket,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api/client";
import { formQuery, formsQuery } from "@/lib/api/forms";
import { showError } from "@/lib/notify";
import { DEFAULT_THEME } from "@/lib/theme";
import { cn } from "@/lib/utils";
import type { QuestionType } from "@/types/api";

export interface TemplatePreset {
  id: string;
  title: string;
  subtitle: string;
  icon: typeof MessageSquareHeart;
  accent: string;
  questions: { type: QuestionType; title: string; required?: boolean }[];
}

export const WORKSPACE_TEMPLATES: TemplatePreset[] = [
  {
    id: "feedback",
    title: "Customer Feedback & NPS",
    subtitle: "Rating scale + open feedback + follow-up email",
    icon: MessageSquareHeart,
    accent: "bg-[#EEF4FF] text-[#0445AF]",
    questions: [
      { type: "rating", title: "How likely are you to recommend us to a friend?", required: true },
      { type: "short_text", title: "What is the #1 thing we could improve?" },
      { type: "email", title: "Your email (optional, if you'd like a follow-up)" },
    ],
  },
  {
    id: "waitlist",
    title: "Product Waitlist & Beta",
    subtitle: "Name + work email + automation goals",
    icon: Rocket,
    accent: "bg-[#ECFDF5] text-emerald-700",
    questions: [
      { type: "short_text", title: "What's your full name?", required: true },
      { type: "email", title: "What's your work email?", required: true },
      { type: "multiple_choice", title: "What are you hoping to automate first?" },
    ],
  },
  {
    id: "hiring",
    title: "Engineering Candidate Intake",
    subtitle: "Contact info + resume PDF upload + intro",
    icon: Briefcase,
    accent: "bg-[#FFF5F0] text-[#E05A2B]",
    questions: [
      { type: "short_text", title: "Full name", required: true },
      { type: "email", title: "Email address", required: true },
      { type: "file_upload", title: "Upload your resume / CV (PDF)", required: true },
    ],
  },
  {
    id: "checkout",
    title: "Event RSVP & Paytm Checkout",
    subtitle: "Attendee details + inline card/UPI payment",
    icon: CalendarCheck,
    accent: "bg-violet-50 text-violet-700",
    questions: [
      { type: "short_text", title: "Attendee full name", required: true },
      { type: "email", title: "Ticket delivery email", required: true },
      { type: "payment", title: "Complete event pass checkout", required: true },
    ],
  },
];

const AI_PROMPTS = [
  "Test classmates' knowledge of a research topic",
  "Identify eligible participants for a user study",
  "SaaS customer onboarding & billing survey",
  "Paid workshop registration with file upload",
];

export function buildQuestionsFromPrompt(prompt: string): {
  title: string;
  questions: { type: QuestionType; title: string; required?: boolean }[];
} {
  const clean = prompt.trim();
  const title = clean.length > 48 ? `${clean.slice(0, 45)}…` : clean || "AI Generated Form";
  const lower = clean.toLowerCase();

  if (
    lower.includes("payment") ||
    lower.includes("paytm") ||
    lower.includes("checkout") ||
    lower.includes("ticket")
  ) {
    return {
      title,
      questions: [
        { type: "short_text", title: "What is your full name?", required: true },
        { type: "email", title: "Where should we send your receipt?", required: true },
        { type: "payment", title: "Complete your payment", required: true },
      ],
    };
  }
  if (
    lower.includes("research") ||
    lower.includes("study") ||
    lower.includes("participant") ||
    lower.includes("classmate")
  ) {
    return {
      title,
      questions: [
        { type: "short_text", title: "What is your full name or participant ID?", required: true },
        { type: "email", title: "Best email to reach you for the study?", required: true },
        {
          type: "multiple_choice",
          title: "What is your current experience level with this topic?",
          required: true,
        },
        {
          type: "yes_no",
          title: "Do you consent to participate in this research study?",
          required: true,
        },
      ],
    };
  }
  return {
    title,
    questions: [
      { type: "short_text", title: `Welcome! What's your name?`, required: true },
      { type: "email", title: "What's your email address?", required: true },
      {
        type: "rating",
        title: `How would you rate your experience with ${title}?`,
        required: true,
      },
      { type: "long_text", title: "Any additional thoughts or feedback?" },
    ],
  };
}

export function CreateFormModal({
  open,
  onClose,
  onStartScratch,
  isCreatingScratch,
}: {
  open: boolean;
  onClose: () => void;
  onStartScratch: () => void;
  isCreatingScratch: boolean;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [aiPrompt, setAiPrompt] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  if (!open) return null;

  const createFromBlueprint = async (
    id: string,
    title: string,
    questions: { type: QuestionType; title: string; required?: boolean }[],
  ) => {
    setBusyId(id);
    try {
      const form = await api.post("/forms");
      await api.patch("/forms/{form_id}", {
        path: { form_id: form.id },
        body: { title, theme: DEFAULT_THEME },
      });
      for (let i = 0; i < questions.length; i++) {
        const q = questions[i]!;
        await api.post("/forms/{form_id}/questions", {
          path: { form_id: form.id },
          body: { type: q.type, title: q.title, required: q.required ?? false, position: i },
        });
      }
      await queryClient.invalidateQueries({ queryKey: formsQuery.queryKey });
      await queryClient.invalidateQueries({ queryKey: formQuery(form.id).queryKey });
      toast.success(`Created “${title}”`);
      onClose();
      router.push(`/forms/${form.id}/create`);
    } catch (err) {
      showError(err);
    } finally {
      setBusyId(null);
    }
  };

  const handleAiGenerate = () => {
    if (!aiPrompt.trim()) {
      toast.error("Describe the form you want to build first");
      return;
    }
    const blueprint = buildQuestionsFromPrompt(aiPrompt);
    void createFromBlueprint("ai", blueprint.title, blueprint.questions);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Create a new form"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
    >
      <div className="relative max-h-[90dvh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-line bg-panel p-6 text-ink shadow-2xl sm:p-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-5 right-5 grid size-9 place-items-center rounded-full border border-line bg-canvas text-ink-muted hover:text-ink"
        >
          <X className="size-4" />
        </button>

        <h2 className="text-2xl font-semibold tracking-tight">Create a new form</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Start blank, generate questions instantly with Formflow AI, or pick a template.
        </p>

        {/* Option 1: AI Form Generator */}
        <div className="mt-6 rounded-2xl border border-[#7C3AED]/25 bg-gradient-to-br from-[#7C3AED]/8 to-[#0445AF]/5 p-5">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-[#7C3AED] uppercase">
            <Sparkles className="size-3.5" /> Create with Formflow AI
          </div>
          <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
            <Input
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAiGenerate()}
              placeholder="e.g. Customer feedback survey with NPS rating and follow-up..."
              className="h-10 bg-panel"
            />
            <Button
              onClick={handleAiGenerate}
              disabled={busyId !== null}
              className="h-10 shrink-0 rounded-xl bg-[#262627] px-5 text-white hover:bg-[#3a3a3c]"
            >
              <Wand2 className="size-4" />
              {busyId === "ai" ? "Generating…" : "Generate form"}
            </Button>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {AI_PROMPTS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setAiPrompt(p)}
                className="rounded-full border border-line bg-panel px-3 py-1 text-[11px] font-medium text-ink-muted transition hover:border-ink/30 hover:text-ink"
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        {/* Option 2: Start from Scratch + Templates */}
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            disabled={isCreatingScratch || busyId !== null}
            onClick={() => {
              onStartScratch();
              onClose();
            }}
            className="flex items-center gap-3.5 rounded-2xl border border-dashed border-ink/25 bg-canvas p-4 text-left transition hover:border-ink/50 hover:bg-panel"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#262627] text-white">
              <FilePlus2 className="size-5" />
            </span>
            <div>
              <p className="text-sm font-semibold">
                {isCreatingScratch ? "Creating…" : "Start from scratch"}
              </p>
              <p className="text-xs text-ink-muted">Open a blank canvas and add blocks</p>
            </div>
          </button>

          {WORKSPACE_TEMPLATES.map((tpl) => {
            const Icon = tpl.icon;
            const busy = busyId === tpl.id;
            return (
              <button
                key={tpl.id}
                type="button"
                disabled={busyId !== null}
                onClick={() => void createFromBlueprint(tpl.id, tpl.title, tpl.questions)}
                className="flex items-center gap-3.5 rounded-2xl border border-line bg-canvas p-4 text-left transition hover:border-ink/25 hover:bg-panel disabled:opacity-60"
              >
                <span
                  className={cn("grid size-10 shrink-0 place-items-center rounded-xl", tpl.accent)}
                >
                  <Icon className="size-5" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{busy ? "Creating…" : tpl.title}</p>
                  <p className="truncate text-xs text-ink-muted">{tpl.subtitle}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
