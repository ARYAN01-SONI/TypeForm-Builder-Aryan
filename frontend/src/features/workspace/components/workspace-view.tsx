"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BarChart3,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Edit3,
  ExternalLink,
  Folder,
  HelpCircle,
  LayoutGrid,
  LayoutTemplate,
  List,
  Menu,
  Mic,
  Palette,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
  Webhook,
  Workflow,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { EmptyState } from "@/components/common/empty-state";
import { motion } from "framer-motion";
import { AppThemeSwitcher } from "@/components/common/app-theme-switcher";
import { LanguageSwitcher } from "@/components/common/language-switcher";
import { exportFormAsPdf } from "@/lib/export-form-pdf";
import { useAppTheme } from "@/lib/app-theme-store";
import { ProBadge } from "@/components/common/pro-badge";
import { useIsPro } from "@/lib/billing/subscription-store";
import { useT } from "@/lib/i18n/i18n-store";
import { UserAvatar } from "@/components/common/user-avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { PlansModal } from "@/features/billing/components/plans-modal";
import { api } from "@/lib/api/client";
import { formQuery, formsQuery, useRenameForm } from "@/lib/api/forms";
import { DEFAULT_USER, useAuthStore, useHydrated } from "@/lib/auth/auth-store";
import { LivePreviewModal } from "@/features/builder/components/live-preview-modal";
import { getActivePlan, useSubscriptionStore } from "@/lib/billing/subscription-store";
import { showError } from "@/lib/notify";
import { cn } from "@/lib/utils";
import { useSpeechInput } from "@/lib/voice/use-voice";
import type { FormDetail, FormListItem } from "@/types/api";
import { useCreateForm, useDeleteForm, useDuplicateForm } from "../api";
import {
  CreateFormModal,
  WORKSPACE_TEMPLATES,
  buildQuestionsFromPrompt,
} from "./create-form-modal";
import { FormCard, FormRow, rowGrid } from "./form-item";
import { RenameDialog } from "./rename-dialog";

type Sort = "updated" | "name";
type AdminTab =
  | "forms"
  | "contacts"
  | "automations"
  | "insights"
  | "pages"
  | "research"
  | "accounts";

interface AccountSummary {
  id: string;
  name: string;
  email: string;
  created_at: string;
  form_count: number;
  response_count: number;
  forms: {
    id: string;
    title: string;
    status: string;
    slug: string;
    public_url: string;
    response_count: number;
  }[];
}

const AI_SUGGESTIONS = [
  {
    id: "quiz",
    text: "Test classmates' knowledge of your research topic and discover which concepts need clearer explanations or further investigation.",
    prompt: "Research topic knowledge quiz",
  },
  {
    id: "study",
    text: "Identify eligible participants with questions about demographics, experience, availability, and consent before inviting them to your study.",
    prompt: "Research participant screening & consent",
  },
];

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";

export function WorkspaceView() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const hydrated = useHydrated();
  const rawUser = useAuthStore((s) => s.user);
  const user = hydrated ? rawUser : DEFAULT_USER;
  const login = useAuthStore((s) => s.login);
  const { meta, locale } = useT();
  const { theme } = useAppTheme();
  const activeThemeId = hydrated ? theme.id : "light";
  const appDark = hydrated && theme.isDark;
  const { isPro, activePlanId } = useIsPro();
  const activePlan = getActivePlan(activePlanId);

  const { data: forms, error, refetch } = useQuery(formsQuery);
  const { data: allAccounts, refetch: refetchAccounts } = useQuery<AccountSummary[]>({
    queryKey: ["admin-accounts"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE}/admin/accounts`);
      if (!res.ok) throw new Error("Could not load accounts");
      return res.json() as Promise<AccountSummary[]>;
    },
  });

  const create = useCreateForm();
  const rename = useRenameForm();
  const duplicate = useDuplicateForm();
  const remove = useDeleteForm();

  const [activeTab, setActiveTab] = useState<AdminTab>("forms");
  const [renaming, setRenaming] = useState<FormListItem | null>(null);
  const [deleting, setDeleting] = useState<FormListItem | null>(null);
  const [previewForm, setPreviewForm] = useState<FormDetail | null>(null);
  const [previewPublishing, setPreviewPublishing] = useState(false);
  const [view, setView] = useState<"list" | "grid">("list");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<Sort>("updated");

  const [plansOpen, setPlansOpen] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [dismissedCards, setDismissedCards] = useState<string[]>([]);
  const [workspaces, setWorkspaces] = useState<string[]>(["My workspace"]);
  const [activeWorkspace, setActiveWorkspace] = useState("My workspace");
  const [privateOpen, setPrivateOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [aiInput, setAiInput] = useState("");
  const [aiBusy, setAiBusy] = useState(false);

  // Editable workspace bio / scratchpad notes
  const [editingNotes, setEditingNotes] = useState(false);
  const [workspaceNotes, setWorkspaceNotes] = useState(
    "Add your team notes, launch checklist, or form instructions here...",
  );

  useEffect(() => {
    try {
      const saved = localStorage.getItem(`formflow-ws-notes-${user.email}`);
      if (saved) setWorkspaceNotes(saved);
    } catch {
      // ignore
    }
  }, [user.email]);

  const saveWorkspaceNotes = () => {
    try {
      localStorage.setItem(`formflow-ws-notes-${user.email}`, workspaceNotes);
    } catch {
      // ignore
    }
    setEditingNotes(false);
    toast.success("Workspace notes saved");
  };

  const { listening, start: startVoice, stop: stopVoice } = useSpeechInput((spoken) => {
    setAiInput((prev) => (prev ? `${prev} ${spoken}` : spoken));
  });

  const generateWithAi = async (promptText: string) => {
    if (!promptText.trim()) return;
    setAiBusy(true);
    try {
      const blueprint = buildQuestionsFromPrompt(promptText);
      const form = await api.post("/forms");
      await api.patch("/forms/{form_id}", {
        path: { form_id: form.id },
        body: { title: blueprint.title },
      });
      for (let i = 0; i < blueprint.questions.length; i++) {
        const q = blueprint.questions[i]!;
        await api.post("/forms/{form_id}/questions", {
          path: { form_id: form.id },
          body: { type: q.type, title: q.title, required: q.required ?? false, position: i },
        });
      }
      await queryClient.invalidateQueries({ queryKey: formsQuery.queryKey });
      await queryClient.invalidateQueries({ queryKey: formQuery(form.id).queryKey });
      toast.success(`Created “${blueprint.title}” with Formflow AI`);
      setAiInput("");
      router.push(`/forms/${form.id}/create`);
    } catch (err) {
      showError(err);
    } finally {
      setAiBusy(false);
    }
  };

  const needle = search.trim().toLowerCase();
  const shown = forms
    ?.filter((f) => f.title.toLowerCase().includes(needle))
    .sort((a, b) => (sort === "name" ? a.title.localeCompare(b.title) : 0));

  const totalResponses = forms?.reduce((sum, f) => sum + (f.response_count ?? 0), 0) ?? 0;
  const usagePct = Math.min(100, Math.round((totalResponses / activePlan.responseLimit) * 100));

  const openWorkspacePreview = async (formId: string) => {
    try {
      const detail = await api.get("/forms/{form_id}", { path: { form_id: formId } });
      setPreviewForm(detail);
    } catch (err) {
      showError(err);
    }
  };

  const publishFromPreview = async () => {
    if (!previewForm) return;
    setPreviewPublishing(true);
    try {
      const updated = await api.post("/forms/{form_id}/publish", {
        path: { form_id: previewForm.id },
        body: { published: true },
      });
      setPreviewForm(updated);
      await queryClient.invalidateQueries({ queryKey: formsQuery.queryKey });
      toast.success("Form published! Public link is ready.");
    } catch (err) {
      showError(err);
    } finally {
      setPreviewPublishing(false);
    }
  };

  const downloadWorkspacePdf = async (formId: string) => {
    try {
      const detail = await api.get("/forms/{form_id}", { path: { form_id: formId } });
      exportFormAsPdf(detail);
      toast.success("PDF print view opened — choose Save as PDF!");
    } catch (err) {
      showError(err);
    }
  };

  const itemProps = (form: FormListItem) => ({
    form,
    onPreview: () => void openWorkspacePreview(form.id),
    onDownloadPdf: () => void downloadWorkspacePdf(form.id),
    onRename: () => setRenaming(form),
    onDuplicate: () => duplicate.mutate(form.id),
    onDelete: () => setDeleting(form),
  });

  const visibleSuggestions = AI_SUGGESTIONS.filter((c) => !dismissedCards.includes(c.id));

  return (
    <div
      dir={meta.dir}
      className={cn(
        "flex min-h-dvh flex-col transition-colors duration-300",
        activeThemeId === "dark-purple"
          ? "bg-[#120926] text-white"
          : activeThemeId === "midnight-blue"
            ? "bg-[#091124] text-white"
            : activeThemeId === "emerald-dark"
              ? "bg-[#071A14] text-white"
              : "bg-[#FAFAFA] text-[#191919]",
      )}
    >
      {/* Real Typeform Admin Top Header */}
      <header
        className={cn(
          "sticky top-0 z-40 border-b transition-colors duration-300",
          activeThemeId === "dark-purple"
            ? "border-[#321E66] bg-[#1B0F3A] text-white"
            : activeThemeId === "midnight-blue"
              ? "border-[#1E315E] bg-[#0F1B38] text-white"
              : activeThemeId === "emerald-dark"
                ? "border-[#174A3A] bg-[#0C2920] text-white"
                : "border-[#E5E5E5] bg-white text-[#191919]",
        )}
      >
        <div className="flex h-13 items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen((o) => !o)}
              aria-label="Toggle workspace sidebar"
              className="grid size-8 place-items-center rounded-lg border border-[#E5E5E5] bg-white text-[#191919] md:hidden"
            >
              {mobileSidebarOpen ? <X className="size-4" /> : <Menu className="size-4" />}
            </button>
            <Link href="/" className="flex items-center gap-2.5">
              <span className="grid size-7 place-items-center rounded-md bg-[#191919] text-xs font-bold text-white">
                {(user.name || "F").charAt(0).toUpperCase()}
              </span>
              <span className="flex items-center gap-1 text-sm font-semibold">
                {user.workspaceName || user.name || "My Workspace"}
                <ChevronDown className="size-3.5 text-[#737373]" />
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setActiveTab("accounts")}
              className="hidden items-center gap-1.5 rounded-md border border-[#E5E5E5] bg-[#FAFAFA] px-2.5 py-1 text-xs font-semibold text-[#191919] transition hover:bg-[#F2F2F2] md:inline-flex"
            >
              <Users className="size-3.5" /> All Accounts ({allAccounts?.length ?? 1})
            </button>
            <Link
              href={forms?.[0] ? `/forms/${forms[0].id}/connect` : "/account"}
              className="hidden items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-[#525252] transition hover:bg-[#F5F5F5] lg:inline-flex"
            >
              <Webhook className="size-3.5" /> Integrations
            </Link>
            <Link
              href={forms?.[0] ? `/forms/${forms[0].id}/create` : "/account"}
              className="hidden items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-[#525252] transition hover:bg-[#F5F5F5] lg:inline-flex"
            >
              <Palette className="size-3.5" /> Brand kit
            </Link>
            <button
              type="button"
              onClick={() => setPlansOpen(true)}
              className="rounded-md bg-[#0D7A5F] px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#0A644E]"
            >
              {isPro ? <span className="inline-flex items-center gap-1">Pro Active <ProBadge label={activePlan.name.toUpperCase()} /></span> : "View plans"}
            </button>
            <Link href="/account" className="hidden items-center gap-1 rounded-md border border-[#E5E5E5] bg-white px-2.5 py-1 text-xs font-medium text-[#191919] transition hover:bg-[#F5F5F5] xl:inline-flex">Edit Profile</Link>
            <AppThemeSwitcher compact />
            <LanguageSwitcher variant="light" />
            <button
              type="button"
              onClick={() =>
                toast.info("Press + Create form or use Formflow AI below to build instantly!")
              }
              aria-label="Help"
              className="hidden size-8 place-items-center rounded-full text-[#737373] hover:bg-[#F5F5F5] sm:grid"
            >
              <HelpCircle className="size-4" />
            </button>
            <UserAvatar />
          </div>
        </div>

        {/* Sub-Nav Tabs */}
        <nav
          aria-label="Workspace sections"
          className="flex items-center gap-1 overflow-x-auto px-4 sm:px-6"
        >
          {(
            [
              { id: "forms", label: "Forms", Icon: LayoutTemplate },
              { id: "contacts", label: "Contacts", Icon: Users },
              { id: "automations", label: "Automations", Icon: Workflow },
              { id: "insights", label: "Insights", Icon: BarChart3, badge: true },
              { id: "pages", label: "Pages", Icon: LayoutGrid },
              { id: "research", label: "Research Flow", Icon: Compass },
              { id: "accounts", label: "All Accounts", Icon: ShieldCheck },
            ] as const
          ).map(({ id, label, Icon, ...rest }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveTab(id);
                  if (id === "accounts") void refetchAccounts();
                }}
                className={cn(
                  "relative inline-flex shrink-0 items-center gap-1.5 px-3 py-2.5 text-xs font-medium transition",
                  active ? (appDark ? "font-semibold text-white" : "font-semibold text-[#191919]") : (appDark ? "text-white/65 hover:text-white" : "text-[#737373] hover:text-[#191919]"),
                )}
              >
                <Icon className="size-3.5" />
                {label}
                {"badge" in rest && rest.badge && (
                  <span className="grid size-4 place-items-center rounded-full bg-[#0D7A5F]/12 text-[9px] font-bold text-[#0D7A5F]">
                    ✦
                  </span>
                )}
                {active && (
                  <span className={cn("absolute inset-x-2 bottom-0 h-0.5 rounded-full", appDark ? "bg-[#A855F7]" : "bg-[#191919]")} />
                )}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Body: Left Sidebar + Main Content */}
      <div className="flex flex-1 flex-col md:flex-row">
        {/* Left Sidebar */}
        <aside
          className={cn(
            "w-full shrink-0 flex-col justify-between border-b p-4 transition-colors duration-300 md:flex md:w-64 md:border-r md:border-b-0",
            activeThemeId === "dark-purple"
              ? "border-[#321E66] bg-[#170C33] text-white"
              : activeThemeId === "midnight-blue"
                ? "border-[#1E315E] bg-[#0D1730] text-white"
                : activeThemeId === "emerald-dark"
                  ? "border-[#174A3A] bg-[#0A221A] text-white"
                  : "border-[#E5E5E5] bg-white text-[#191919]",
            mobileSidebarOpen ? "flex" : "hidden",
          )}
        >
          <div className="space-y-4">
            <Button
              onClick={() => setCreateModalOpen(true)}
              disabled={create.isPending}
              className="h-10 w-full justify-center rounded-lg bg-[#262627] text-sm font-semibold text-white hover:bg-[#3A3A3C]"
            >
              <Plus className="size-4" /> {locale === "hi" ? "फ़ॉर्म बनाएं" : locale === "es" ? "Crear formulario" : locale === "fr" ? "Créer" : locale === "de" ? "Erstellen" : locale === "ja" ? "作成" : locale === "ar" ? "إنشاء نموذج" : "Create form"}
            </Button>

            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-[#737373]" />
              <Input
                type="search"
                aria-label="Search"
                placeholder="Search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-9 border-[#E5E5E5] bg-[#FAFAFA] pl-8 text-xs"
              />
            </div>

            <div className="pt-1">
              <div className="flex items-center justify-between px-1 text-xs font-medium text-[#525252]">
                <span className="flex items-center gap-1.5">
                  <Folder className="size-3.5" /> Workspaces
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const name = `Workspace ${workspaces.length + 1}`;
                    setWorkspaces((w) => [...w, name]);
                    setActiveWorkspace(name);
                    toast.success(`Created ${name}`);
                  }}
                  aria-label="Add workspace"
                  className="grid size-6 place-items-center rounded hover:bg-[#F5F5F5]"
                >
                  <Plus className="size-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setPrivateOpen((o) => !o)}
                className="mt-3 flex w-full items-center justify-between px-1 text-xs font-semibold text-[#737373]"
              >
                <span>Private</span>
                {privateOpen ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
              </button>

              {privateOpen && (
                <div className="mt-1.5 space-y-1">
                  {workspaces.map((ws) => (
                    <button
                      key={ws}
                      type="button"
                      onClick={() => {
                        setActiveWorkspace(ws);
                        setActiveTab("forms");
                      }}
                      className={cn(
                        "flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition",
                        activeWorkspace === ws
                          ? "bg-[#F2F2F2] font-semibold text-[#191919]"
                          : "text-[#525252] hover:bg-[#F7F7F7]",
                      )}
                    >
                      <span className="truncate">{ws}</span>
                      <span className="text-[11px] text-[#737373]">{forms?.length ?? 0}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Bottom Sidebar: Responses Collected + Increase Limit + Ask Formflow AI */}
          <div className="mt-6 space-y-4 border-t border-[#E5E5E5] pt-4">
            <div>
              <p className="text-xs font-medium text-[#525252]">Responses collected</p>
              <p className="mt-1 text-sm font-semibold">
                {totalResponses} / {activePlan.responseLimit.toLocaleString()}
              </p>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E5E5E5]">
                <div
                  style={{ width: `${usagePct}%` }}
                  className="h-full rounded-full bg-[#0D7A5F] transition-all duration-500"
                />
              </div>
              <button
                type="button"
                onClick={() => setPlansOpen(true)}
                className="mt-3 w-full rounded-lg border border-[#D4D4D4] bg-white py-1.5 text-xs font-semibold text-[#191919] transition hover:bg-[#F5F5F5]"
              >
                Increase response limit
              </button>
            </div>

            <div className="rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] p-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => (listening ? stopVoice() : startVoice())}
                  title="Dictate form prompt"
                  className={cn(
                    "grid size-7 shrink-0 place-items-center rounded-lg transition",
                    listening
                      ? "bg-rose-500 text-white"
                      : "text-[#737373] hover:bg-white hover:text-[#191919]",
                  )}
                >
                  <Mic className="size-3.5" />
                </button>
                <input
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && void generateWithAi(aiInput)}
                  placeholder={locale === "hi" ? "Formflow AI से पूछें" : locale === "es" ? "Pregunta a Formflow IA" : locale === "fr" ? "Demander à l'IA" : locale === "de" ? "Formflow KI fragen" : locale === "ja" ? "AIに質問" : locale === "ar" ? "اسأل Formflow AI" : "Ask Formflow AI"}
                  className="min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-[#8A8A8A]"
                />
                <button
                  type="button"
                  disabled={aiBusy || !aiInput.trim()}
                  onClick={() => void generateWithAi(aiInput)}
                  aria-label="Generate form with AI"
                  className="grid size-7 shrink-0 place-items-center rounded-lg bg-[#262627] text-white disabled:opacity-35"
                >
                  <Send className="size-3" />
                </button>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Workspace Content */}
        <motion.main key={activeTab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }} className="flex-1 p-4 sm:p-8 text-[#191919]">
          {activeTab === "forms" && (
            <>
              {/* Top Row: Workspace Title + Invite + Sort + List/Grid */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen((o) => !o)}
              aria-label="Toggle workspace sidebar"
              className="grid size-8 place-items-center rounded-lg border border-[#E5E5E5] bg-white text-[#191919] md:hidden"
            >
              {mobileSidebarOpen ? <X className="size-4" /> : <Menu className="size-4" />}
            </button>
                  <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
                    {activeWorkspace}
                  </h1>
                  <button
                    type="button"
                    onClick={() => toast.info("Invite link copied to clipboard!")}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5E5] bg-white px-2.5 py-1 text-xs font-medium text-[#525252] hover:bg-[#F5F5F5]"
                  >
                    <UserPlus className="size-3.5" /> Invite
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <Select value={sort} onValueChange={(value) => setSort(value as Sort)}>
                    <SelectTrigger aria-label="Sort forms" className="h-8 w-36 bg-white text-xs" />
                    <SelectContent>
                      <SelectItem value="updated">Date created</SelectItem>
                      <SelectItem value="name">Name</SelectItem>
                    </SelectContent>
                  </Select>
                  <div
                    role="group"
                    aria-label="View"
                    className="flex rounded-lg border border-[#E5E5E5] bg-white p-0.5"
                  >
                    {(
                      [
                        { value: "list", label: "List", Icon: List },
                        { value: "grid", label: "Grid", Icon: LayoutGrid },
                      ] as const
                    ).map(({ value, label, Icon }) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setView(value)}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition",
                          view === value
                            ? "bg-[#F2F2F2] font-semibold text-[#191919]"
                            : "text-[#737373] hover:text-[#191919]",
                        )}
                      >
                        <Icon className="size-3.5" />
                        <span className="hidden sm:inline">{label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Editable Workspace Notes / Scratchpad */}
              <div className="mt-4 rounded-2xl border border-[#E5E5E5] bg-white px-4 py-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#737373]">
                    Workspace Notes ({user.email})
                  </span>
                  <button
                    type="button"
                    onClick={() => (editingNotes ? saveWorkspaceNotes() : setEditingNotes(true))}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-[#0445AF] hover:bg-[#F5F5F5]"
                  >
                    {editingNotes ? <Check className="size-3.5" /> : <Edit3 className="size-3.5" />}
                    {editingNotes ? "Save" : "Edit"}
                  </button>
                </div>
                {editingNotes ? (
                  <textarea
                    rows={2}
                    value={workspaceNotes}
                    onChange={(e) => setWorkspaceNotes(e.target.value)}
                    className="mt-2 w-full rounded-lg border border-[#D4D4D4] p-2 text-xs outline-none focus:border-[#191919]"
                  />
                ) : (
                  <p className="mt-1 text-xs text-[#525252]">{workspaceNotes}</p>
                )}
              </div>

              {/* Two AI Suggestion Cards */}
              {visibleSuggestions.length > 0 && (
                <div className="mt-5 grid gap-4 lg:grid-cols-2">
                  {visibleSuggestions.map((card) => (
                    <div
                      key={card.id}
                      className="relative flex flex-col justify-between rounded-2xl border border-[#E5E5E5] bg-white p-4 shadow-2xs"
                    >
                      <button
                        type="button"
                        aria-label="Dismiss suggestion"
                        onClick={() => setDismissedCards((d) => [...d, card.id])}
                        className="absolute top-3 right-3 grid size-6 place-items-center rounded-full text-[#737373] hover:bg-[#F5F5F5]"
                      >
                        <X className="size-3.5" />
                      </button>
                      <div className="flex items-start gap-3 pr-6">
                        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#F5F3FF] text-[#7C3AED]">
                          <Sparkles className="size-4" />
                        </span>
                        <p className="text-xs leading-relaxed text-[#404040]">{card.text}</p>
                      </div>
                      <div className="mt-3 pl-11">
                        <button
                          type="button"
                          disabled={aiBusy}
                          onClick={() => void generateWithAi(card.prompt)}
                          className="rounded-lg border border-[#D4D4D4] bg-white px-3 py-1.5 text-xs font-semibold text-[#191919] transition hover:bg-[#F5F5F5]"
                        >
                          {aiBusy ? "Creating…" : "Create form"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Forms Table or Grid */}
              {error ? (
                <div className="mt-6 rounded-2xl border border-[#E5E5E5] bg-white p-6">
                  <EmptyState
                    icon={LayoutGrid}
                    title="Couldn't load your forms"
                    description={error.message}
                    action={
                      <Button variant="secondary" onClick={() => refetch()}>
                        Try again
                      </Button>
                    }
                  />
                </div>
              ) : forms?.length === 0 ? (
                <div className="mt-6 rounded-2xl border border-[#E5E5E5] bg-white p-8">
                  <EmptyState
                    icon={LayoutGrid}
                    title="No forms yet"
                    description="Create your first form from scratch, with AI, or from a template."
                    action={
                      <Button onClick={() => setCreateModalOpen(true)}>
                        <Plus className="size-4" /> {locale === "hi" ? "फ़ॉर्म बनाएं" : locale === "es" ? "Crear formulario" : locale === "fr" ? "Créer" : locale === "de" ? "Erstellen" : locale === "ja" ? "作成" : locale === "ar" ? "إنشاء نموذج" : "Create form"}
                      </Button>
                    }
                  />
                </div>
              ) : shown?.length === 0 ? (
                <div className="mt-6 rounded-2xl border border-[#E5E5E5] bg-white p-8">
                  <EmptyState icon={Search} title={`No forms match “${search.trim()}”`} />
                </div>
              ) : view === "grid" && shown?.length ? (
                <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {shown.map((form) => (
                    <FormCard key={form.id} {...itemProps(form)} />
                  ))}
                </ul>
              ) : (
                <section className="mt-6 overflow-hidden rounded-2xl border border-[#E5E5E5] bg-white">
                  <div
                    className={cn(
                      rowGrid,
                      "border-b border-[#EFEFEF] px-4 py-2.5 text-xs font-medium text-[#737373]",
                    )}
                  >
                    <span>Form</span>
                    <span>Link / Preview</span>
                    <span>Responses</span>
                    <span className="hidden sm:inline">Updated</span>
                  </div>
                  <ul className="divide-y divide-[#F2F2F2]">
                    {shown
                      ? shown.map((form) => <FormRow key={form.id} {...itemProps(form)} />)
                      : Array.from({ length: 3 }, (_, i) => (
                          <li key={i} className="flex items-center gap-3 px-4 py-3" aria-hidden>
                            <span className="size-10 animate-pulse rounded-md bg-[#F2F2F2]" />
                            <span className="h-4 w-48 animate-pulse rounded bg-[#F2F2F2]" />
                          </li>
                        ))}
                  </ul>
                </section>
              )}
            </>
          )}

          {activeTab === "accounts" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold">All Registered Accounts</h2>
                  <p className="mt-1 text-xs text-[#737373]">
                    See every account in the database, their forms, public links, and switch into
                    any account in 1 click.
                  </p>
                </div>
                <Button variant="secondary" size="sm" onClick={() => void refetchAccounts()}>
                  Refresh list
                </Button>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {(allAccounts ?? []).map((acc) => {
                  const isCurrent = acc.email.toLowerCase() === user.email.toLowerCase();
                  return (
                    <div
                      key={acc.id}
                      className={cn(
                        "rounded-2xl border bg-white p-5 transition",
                        isCurrent ? "border-[#0D7A5F] ring-1 ring-[#0D7A5F]" : "border-[#E5E5E5]",
                      )}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen((o) => !o)}
              aria-label="Toggle workspace sidebar"
              className="grid size-8 place-items-center rounded-lg border border-[#E5E5E5] bg-white text-[#191919] md:hidden"
            >
              {mobileSidebarOpen ? <X className="size-4" /> : <Menu className="size-4" />}
            </button>
                          <span className="grid size-10 place-items-center rounded-full bg-[#191919] text-xs font-bold text-white">
                            {acc.name.slice(0, 2).toUpperCase()}
                          </span>
                          <div>
                            <p className="text-sm font-semibold">{acc.name}</p>
                            <p className="text-xs text-[#737373]">{acc.email}</p>
                          </div>
                        </div>
                        {isCurrent ? (
                          <span className="rounded-full bg-[#0D7A5F]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[#0D7A5F]">
                            Active
                          </span>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              login(acc.email, acc.name);
                              queryClient.clear();
                              setActiveTab("forms");
                              toast.success(`Switched to ${acc.name} (${acc.email})`);
                            }}
                          >
                            Switch account
                          </Button>
                        )}
                      </div>

                      <div className="mt-4 flex gap-4 text-xs text-[#525252]">
                        <span>
                          <strong>{acc.form_count}</strong> forms
                        </span>
                        <span>
                          <strong>{acc.response_count}</strong> responses
                        </span>
                      </div>

                      {acc.forms.length > 0 && (
                        <div className="mt-3 space-y-1.5 border-t border-[#F0F0F0] pt-3">
                          {acc.forms.slice(0, 3).map((f) => (
                            <div
                              key={f.id}
                              className="flex items-center justify-between gap-2 text-xs"
                            >
                              <span className="truncate font-medium">{f.title}</span>
                              {f.status === "published" ? (
                                <a
                                  href={`/to/${f.slug}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#0D7A5F] hover:underline"
                                >
                                  Open <ExternalLink className="size-3" />
                                </a>
                              ) : (
                                <span className="text-[#8A8A8A]">Draft</span>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === "contacts" && (
            <div className="rounded-2xl border border-[#E5E5E5] bg-white p-6">
              <h2 className="text-lg font-semibold">Contacts &amp; Respondents</h2>
              <p className="mt-1 text-xs text-[#737373]">
                Contacts are automatically captured whenever a respondent submits an Email or Name
                block.
              </p>
              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] p-4">
                  <p className="text-xs text-[#737373]">Total Responses</p>
                  <p className="mt-1 text-2xl font-bold">{totalResponses}</p>
                </div>
                <div className="rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] p-4">
                  <p className="text-xs text-[#737373]">Active Forms</p>
                  <p className="mt-1 text-2xl font-bold">{forms?.length ?? 0}</p>
                </div>
                <div className="rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] p-4">
                  <p className="text-xs text-[#737373]">Plan Quota</p>
                  <p className="mt-1 text-2xl font-bold">
                    {activePlan.responseLimit.toLocaleString()}
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === "automations" && (
            <div className="rounded-2xl border border-[#E5E5E5] bg-white p-6">
              <h2 className="text-lg font-semibold">Automations &amp; Webhooks</h2>
              <p className="mt-1 text-xs text-[#737373]">
                Open any form&apos;s Connect tab to trigger Slack, Google Sheets, Notion, HubSpot, or
                signed webhooks on every submission.
              </p>
              <div className="mt-5 space-y-2.5">
                {forms?.map((f) => (
                  <div
                    key={f.id}
                    className="flex items-center justify-between rounded-xl border border-[#E5E5E5] p-3.5"
                  >
                    <span className="text-sm font-medium">{f.title}</span>
                    <Link
                      href={`/forms/${f.id}/connect`}
                      className="rounded-lg bg-[#262627] px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Configure Connect →
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "insights" && (
            <div className="rounded-2xl border border-[#E5E5E5] bg-white p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold">Workspace Insights</h2>
                  <p className="mt-1 text-xs text-[#737373]">
                    Completion rates and response volume across your forms.
                  </p>
                </div>
                <span className="rounded-full bg-[#0D7A5F]/12 px-3 py-1 text-xs font-semibold text-[#0D7A5F]">
                  {activePlan.name} Plan
                </span>
              </div>
              <div className="mt-5 space-y-2.5">
                {forms?.map((f) => (
                  <div
                    key={f.id}
                    className="flex items-center justify-between rounded-xl border border-[#E5E5E5] p-3.5"
                  >
                    <div>
                      <p className="text-sm font-medium">{f.title}</p>
                      <p className="text-xs text-[#737373]">
                        {f.response_count ?? 0} responses · {f.status}
                      </p>
                    </div>
                    <Link
                      href={`/forms/${f.id}/results`}
                      className="rounded-lg border border-[#D4D4D4] px-3 py-1.5 text-xs font-semibold hover:bg-[#F5F5F5]"
                    >
                      View Results →
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          )}

          {(activeTab === "pages" || activeTab === "research") && (
            <div className="rounded-2xl border border-[#E5E5E5] bg-white p-6">
              <h2 className="text-lg font-semibold">
                {activeTab === "pages" ? "Landing & Thank-You Pages" : "Research Flow Templates"}
              </h2>
              <p className="mt-1 text-xs text-[#737373]">
                Launch a proven conversational flow with one click.
              </p>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {WORKSPACE_TEMPLATES.map((tpl) => {
                  const Icon = tpl.icon;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => void generateWithAi(tpl.title)}
                      className="flex items-center gap-3 rounded-xl border border-[#E5E5E5] p-4 text-left transition hover:border-[#191919]/30 hover:bg-[#FAFAFA]"
                    >
                      <span className={cn("grid size-10 place-items-center rounded-xl", tpl.accent)}>
                        <Icon className="size-5" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold">{tpl.title}</p>
                        <p className="text-xs text-[#737373]">{tpl.subtitle}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </motion.main>
      </div>

      {/* Modals */}
      <PlansModal open={plansOpen} onClose={() => setPlansOpen(false)} />

      {previewForm && (
        <LivePreviewModal
          form={previewForm}
          open
          onClose={() => setPreviewForm(null)}
          onPublish={() => void publishFromPreview()}
          publishing={previewPublishing}
        />
      )}
      <CreateFormModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onStartScratch={() => create.mutate()}
        isCreatingScratch={create.isPending}
      />

      {renaming && (
        <RenameDialog
          title={renaming.title}
          onRename={(title) =>
            rename.mutate(
              { formId: renaming.id, title },
              { onSuccess: () => toast.success("Form renamed") },
            )
          }
          onClose={() => setRenaming(null)}
        />
      )}
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete “${deleting?.title}”?`}
        description={
          (deleting?.response_count ?? 0)
            ? `The form and its ${deleting?.response_count} responses are deleted for good.`
            : "The form is deleted for good."
        }
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          if (deleting) remove.mutate(deleting.id);
          setDeleting(null);
        }}
      />
    </div>
  );
}
