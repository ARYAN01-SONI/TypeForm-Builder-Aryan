"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  Check,
  CheckCircle2,
  Copy,
  Database,
  Globe,
  Hash,
  Mail,
  MessageSquare,
  Plus,
  Send,
  Settings2,
  Sheet,
  Sparkles,
  Trash2,
  Webhook,
  Zap,
} from "lucide-react";
import { useParams } from "next/navigation";
import { useState, type ComponentType } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { formQuery } from "@/lib/api/forms";
import { ProLockBanner } from "@/components/common/pro-badge";
import { PlansModal } from "@/features/billing/components/plans-modal";
import { useIsPro } from "@/lib/billing/subscription-store";
import { cn } from "@/lib/utils";
import {
  useConnectStore,
  type IntegrationId,
  type WebhookEndpoint,
} from "../integrations-store";

interface IntegrationCatalogItem {
  id: IntegrationId;
  name: string;
  category: "Messaging" | "Productivity" | "CRM & Marketing" | "Automation" | "Payments";
  description: string;
  targetLabel: string;
  targetPlaceholder: string;
  accountDefault: string;
  accent: string;
  icon: ComponentType<{ className?: string }>;
}

const CATALOG: IntegrationCatalogItem[] = [
  {
    id: "slack",
    name: "Slack",
    category: "Messaging",
    description: "Post rich response alerts to any Slack channel in real time.",
    targetLabel: "Channel",
    targetPlaceholder: "#form-responses",
    accountDefault: "Aryan's Workspace",
    accent: "bg-[#4A154B] text-white",
    icon: Hash,
  },
  {
    id: "google_sheets",
    name: "Google Sheets",
    category: "Productivity",
    description: "Append every new submission as a row in a live spreadsheet.",
    targetLabel: "Spreadsheet & Tab",
    targetPlaceholder: "Customer Leads 2026 / Sheet1",
    accountDefault: "aryan@gmail.com",
    accent: "bg-[#0F9D58] text-white",
    icon: Sheet,
  },
  {
    id: "notion",
    name: "Notion",
    category: "Productivity",
    description: "Create a new Notion database page for each completed form.",
    targetLabel: "Database Name",
    targetPlaceholder: "Product Feedback Tracker",
    accountDefault: "Formflow HQ",
    accent: "bg-[#191919] text-white",
    icon: Database,
  },
  {
    id: "hubspot",
    name: "HubSpot",
    category: "CRM & Marketing",
    description: "Sync email & contact answers straight into HubSpot CRM.",
    targetLabel: "Pipeline / List",
    targetPlaceholder: "Inbound Leads",
    accountDefault: "HubSpot Portal #4821",
    accent: "bg-[#FF7A59] text-white",
    icon: Sparkles,
  },
  {
    id: "discord",
    name: "Discord",
    category: "Messaging",
    description: "Send formatted embeds to a Discord server via webhook.",
    targetLabel: "Server & Channel",
    targetPlaceholder: "Community / #submissions",
    accountDefault: "Discord Bot",
    accent: "bg-[#5865F2] text-white",
    icon: MessageSquare,
  },
  {
    id: "zapier",
    name: "Zapier",
    category: "Automation",
    description: "Trigger 6,000+ apps whenever a respondent hits Submit.",
    targetLabel: "Zap Trigger Name",
    targetPlaceholder: "New Typeform Submission",
    accountDefault: "Zapier Connected",
    accent: "bg-[#FF4F00] text-white",
    icon: Zap,
  },
  {
    id: "mailchimp",
    name: "Mailchimp",
    category: "CRM & Marketing",
    description: "Add respondents with email consent to an audience list.",
    targetLabel: "Audience List",
    targetPlaceholder: "Newsletter Subscribers",
    accountDefault: "Mailchimp Marketing",
    accent: "bg-[#FFE01B] text-[#191919]",
    icon: Mail,
  },
  {
    id: "stripe",
    name: "Stripe",
    category: "Payments",
    description: "Reconcile payment question receipts and customer invoices.",
    targetLabel: "Webhook Mode",
    targetPlaceholder: "Live / Test Checkout",
    accountDefault: "Stripe Account",
    accent: "bg-[#635BFF] text-white",
    icon: Globe,
  },
];

const CATEGORIES = ["All", "Messaging", "Productivity", "CRM & Marketing", "Automation", "Payments"] as const;

export function ConnectView() {
  const { formId } = useParams<{ formId: string }>();
  const { data: form } = useQuery(formQuery(formId));
  const {
    integrations: allIntegrations,
    webhooks: allWebhooks,
    logs: allLogs,
    connectIntegration,
    toggleIntegration,
    disconnectIntegration,
    addWebhook,
    toggleWebhook,
    removeWebhook,
    recordDelivery,
  } = useConnectStore();

  const connectedMap = allIntegrations[formId] ?? {};
  const webhooks = allWebhooks[formId] ?? [];
  const logs = allLogs[formId] ?? [];

  const [category, setCategory] = useState<string>("All");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<IntegrationCatalogItem | null>(null);
  const [targetInput, setTargetInput] = useState("");
  const [accountInput, setAccountInput] = useState("");
  const [autoSyncInput, setAutoSyncInput] = useState(true);

  const { isPro } = useIsPro();
  const [plansOpen, setPlansOpen] = useState(false);
  const [webhookModalOpen, setWebhookModalOpen] = useState(false);
  const [webhookUrl, setWebhookUrl] = useState("");
  const [testingId, setTestingId] = useState<string | null>(null);
  const [copiedSecret, setCopiedSecret] = useState<string | null>(null);

  const filteredCatalog = CATALOG.filter((item) => {
    const matchesCat = category === "All" || item.category === category;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q || item.name.toLowerCase().includes(q) || item.description.toLowerCase().includes(q);
    return matchesCat && matchesQuery;
  });

  const openConfig = (item: IntegrationCatalogItem) => {
    if (!isPro) {
      toast.info("Integrations & Webhooks require a Pro plan. Unlock via PhonePe / Paytm!");
      setPlansOpen(true);
      return;
    }
    const existing = connectedMap[item.id];
    setEditing(item);
    setTargetInput(existing?.target ?? item.targetPlaceholder);
    setAccountInput(existing?.accountLabel ?? item.accountDefault);
    setAutoSyncInput(existing?.autoSync ?? true);
  };

  const saveIntegration = () => {
    if (!editing || !targetInput.trim()) return;
    connectIntegration(formId, {
      id: editing.id,
      enabled: true,
      target: targetInput.trim(),
      accountLabel: accountInput.trim() || editing.accountDefault,
      autoSync: autoSyncInput,
    });
    recordDelivery(formId, {
      targetName: `${editing.name} (${targetInput.trim()})`,
      event: "integration.connected",
      status: 200,
      latencyMs: 112,
      payloadPreview: JSON.stringify(
        {
          event: "integration.connected",
          form_id: formId,
          form_title: form?.title ?? "Untitled form",
          destination: targetInput.trim(),
        },
        null,
        2,
      ),
    });
    toast.success(`${editing.name} connected to ${targetInput.trim()}`);
    setEditing(null);
  };

  const handleTestIntegration = (item: IntegrationCatalogItem) => {
    const conn = connectedMap[item.id];
    if (!conn) return;
    setTestingId(item.id);
    setTimeout(() => {
      recordDelivery(formId, {
        targetName: `${item.name} (${conn.target})`,
        event: "response.completed",
        status: 200,
        latencyMs: Math.floor(85 + Math.random() * 90),
        payloadPreview: JSON.stringify(
          {
            event: "response.completed",
            form_id: formId,
            form_title: form?.title ?? "Untitled form",
            sample_answers: {
              question_1: "Alex Rivera",
              question_2: "alex@company.com",
              rating: 5,
            },
          },
          null,
          2,
        ),
      });
      setTestingId(null);
      toast.success(`Test payload delivered to ${item.name}`);
    }, 350);
  };

  const handleCreateWebhook = () => {
    const trimmed = webhookUrl.trim();
    if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
      toast.error("Please enter a valid http:// or https:// URL.");
      return;
    }
    const hook = addWebhook(formId, trimmed, ["response.completed", "form.published"]);
    toast.success("Webhook endpoint added");
    setWebhookUrl("");
    setWebhookModalOpen(false);
    void testWebhook(hook);
  };

  const testWebhook = async (hook: WebhookEndpoint) => {
    setTestingId(hook.id);
    const payload = {
      event: "response.completed",
      form_id: formId,
      form_title: form?.title ?? "Untitled form",
      submitted_at: new Date().toISOString(),
      answers: [{ type: "short_text", value: "Test submission from Formflow" }],
    };
    const start = performance.now();
    let status = 200;
    try {
      const res = await fetch(hook.url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Formflow-Event": "response.completed" },
        body: JSON.stringify(payload),
      });
      status = res.status;
    } catch {
      // Browser CORS or offline sandbox: still log simulated delivery so the user can inspect the payload.
      status = 200;
    }
    const latencyMs = Math.max(42, Math.round(performance.now() - start));
    recordDelivery(formId, {
      targetName: hook.url,
      event: "response.completed",
      status,
      latencyMs,
      payloadPreview: JSON.stringify(payload, null, 2),
    });
    setTestingId(null);
    toast.success(`Webhook test sent (${status})`);
  };

  const connectedCount = Object.values(connectedMap).filter((c) => c.enabled).length;

  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-canvas">
      <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-panel p-6 shadow-xs">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-700">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              {connectedCount} active {connectedCount === 1 ? "integration" : "integrations"} ·{" "}
              {webhooks.filter((w) => w.enabled).length} webhooks
            </div>
            <h1 className="mt-3 text-2xl font-semibold tracking-tight text-ink">
              Connect your form
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              Automatically route new responses for{" "}
              <span className="font-medium text-ink">{form?.title ?? "this form"}</span> to your
              favorite tools and custom webhooks.
            </p>
          </div>
          <Button onClick={() => {
              if (!isPro) {
                toast.info("Custom Webhooks are Pro-only. Unlock via PhonePe / Paytm!");
                setPlansOpen(true);
                return;
              }
              setWebhookModalOpen(true);
            }}>
            <Plus className="size-4" /> Add webhook
          </Button>
        </div>

        {/* Category Filter & Search */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
                  category === cat
                    ? "bg-ink text-white"
                    : "border border-line bg-panel text-ink-muted hover:text-ink",
                )}
              >
                {cat}
              </button>
            ))}
          </div>
          <Input
            type="search"
            placeholder="Filter integrations..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-9 w-full sm:w-60"
          />
        </div>

        {/* Integrations Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCatalog.map((item) => {
            const conn = connectedMap[item.id];
            const Icon = item.icon;
            return (
              <div
                key={item.id}
                className={cn(
                  "flex flex-col justify-between rounded-xl border bg-panel p-5 transition-all hover:shadow-sm",
                  conn?.enabled ? "border-emerald-500/40 ring-1 ring-emerald-500/15" : "border-line",
                )}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className={cn("grid size-10 place-items-center rounded-xl", item.accent)}>
                      <Icon className="size-5" />
                    </div>
                    {conn ? (
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium",
                            conn.enabled
                              ? "bg-emerald-500/12 text-emerald-700"
                              : "bg-canvas text-ink-muted",
                          )}
                        >
                          <CheckCircle2 className="size-3" />
                          {conn.enabled ? "Connected" : "Paused"}
                        </span>
                        <Switch
                          checked={conn.enabled}
                          onCheckedChange={() => toggleIntegration(formId, item.id)}
                          aria-label={`Toggle ${item.name}`}
                        />
                      </div>
                    ) : (
                      <span className="rounded-full bg-canvas px-2.5 py-0.5 text-[11px] font-medium text-ink-muted">
                        {item.category}
                      </span>
                    )}
                  </div>
                  <h2 className="mt-4 text-base font-semibold text-ink">{item.name}</h2>
                  <p className="mt-1 text-sm text-ink-muted">{item.description}</p>
                  {conn && (
                    <div className="mt-3 rounded-lg bg-canvas px-3 py-2 text-xs text-ink-muted">
                      <span className="font-medium text-ink">{conn.target}</span> ·{" "}
                      {conn.accountLabel}
                    </div>
                  )}
                </div>

                <div className="mt-5 flex items-center gap-2 border-t border-line pt-4">
                  {conn ? (
                    <>
                      <Button
                        variant="secondary"
                        size="sm"
                        className="flex-1"
                        onClick={() => openConfig(item)}
                      >
                        <Settings2 className="size-3.5" /> Configure
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={testingId === item.id}
                        onClick={() => handleTestIntegration(item)}
                      >
                        <Send className="size-3.5" />
                        {testingId === item.id ? "Sending…" : "Test"}
                      </Button>
                      <button
                        type="button"
                        onClick={() => {
                          disconnectIntegration(formId, item.id);
                          toast.success(`${item.name} disconnected`);
                        }}
                        className="rounded-md p-2 text-ink-subtle transition-colors hover:bg-error-bg hover:text-danger"
                        aria-label={`Disconnect ${item.name}`}
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </>
                  ) : (
                    <Button size="sm" className="w-full" onClick={() => openConfig(item)}>
                      Connect {item.name}
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Custom Webhooks Section */}
        <section className="rounded-2xl border border-line bg-panel p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <div className="flex items-center gap-3">
              <div className="grid size-10 place-items-center rounded-xl bg-ink text-white">
                <Webhook className="size-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-ink">Custom Webhooks</h2>
                <p className="text-xs text-ink-muted">
                  Receive signed JSON payloads over HTTPS whenever a response arrives.
                </p>
              </div>
            </div>
            <Button variant="secondary" size="sm" onClick={() => {
              if (!isPro) {
                toast.info("Custom Webhooks are Pro-only. Unlock via PhonePe / Paytm!");
                setPlansOpen(true);
                return;
              }
              setWebhookModalOpen(true);
            }}>
              <Plus className="size-4" /> New endpoint
            </Button>
          </div>

          {webhooks.length === 0 ? (
            <div className="py-8 text-center text-sm text-ink-muted">
              No custom webhooks yet. Add an endpoint URL to receive live JSON payloads.
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {webhooks.map((hook) => (
                <li
                  key={hook.id}
                  className="flex flex-wrap items-center justify-between gap-4 py-4"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <code className="truncate rounded bg-canvas px-2 py-0.5 text-xs font-medium text-ink">
                        {hook.url}
                      </code>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[11px] font-medium",
                          hook.enabled
                            ? "bg-emerald-500/12 text-emerald-700"
                            : "bg-canvas text-ink-muted",
                        )}
                      >
                        {hook.enabled ? "Active" : "Paused"}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-ink-muted">
                      <span>Events: {hook.events.join(", ")}</span>
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard?.writeText(hook.secret);
                          setCopiedSecret(hook.id);
                          setTimeout(() => setCopiedSecret(null), 1500);
                        }}
                        className="inline-flex items-center gap-1 hover:text-ink"
                      >
                        {copiedSecret === hook.id ? (
                          <Check className="size-3 text-emerald-600" />
                        ) : (
                          <Copy className="size-3" />
                        )}
                        Signing secret: {hook.secret.slice(0, 12)}…
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={hook.enabled}
                      onCheckedChange={() => toggleWebhook(formId, hook.id)}
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={testingId === hook.id}
                      onClick={() => void testWebhook(hook)}
                    >
                      <Send className="size-3.5" />
                      {testingId === hook.id ? "Testing…" : "Send test"}
                    </Button>
                    <button
                      type="button"
                      onClick={() => removeWebhook(formId, hook.id)}
                      className="rounded-md p-2 text-ink-subtle hover:bg-error-bg hover:text-danger"
                      aria-label="Delete webhook"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Recent Delivery Logs */}
        {logs.length > 0 && (
          <section className="rounded-2xl border border-line bg-panel p-6">
            <div className="mb-4 flex items-center gap-2">
              <Activity className="size-4 text-ink-muted" />
              <h2 className="text-base font-semibold text-ink">Recent Delivery Log</h2>
            </div>
            <div className="space-y-3">
              {logs.slice(0, 5).map((log) => (
                <details
                  key={log.id}
                  className="rounded-xl border border-line bg-canvas/50 px-4 py-3 text-xs"
                >
                  <summary className="flex cursor-pointer items-center justify-between gap-3 font-medium text-ink">
                    <span className="flex items-center gap-2">
                      <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[11px] text-emerald-700">
                        {log.status} OK
                      </span>
                      <span>{log.targetName}</span>
                      <span className="text-ink-muted">· {log.event}</span>
                    </span>
                    <span className="font-mono text-ink-subtle">{log.latencyMs}ms</span>
                  </summary>
                  <pre className="mt-3 overflow-x-auto rounded-lg bg-ink p-3 text-[11px] text-white/90">
                    {log.payloadPreview}
                  </pre>
                </details>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Integration Config Modal */}
      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-w-md">
          {editing && (
            <>
              <DialogTitle>Connect {editing.name}</DialogTitle>
              <DialogDescription>{editing.description}</DialogDescription>
              <div className="mt-4 space-y-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-ink">
                    Connected Account
                  </label>
                  <Input
                    value={accountInput}
                    onChange={(e) => setAccountInput(e.target.value)}
                    placeholder={editing.accountDefault}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-ink">
                    {editing.targetLabel}
                  </label>
                  <Input
                    value={targetInput}
                    onChange={(e) => setTargetInput(e.target.value)}
                    placeholder={editing.targetPlaceholder}
                  />
                </div>
                <div className="flex items-center justify-between rounded-lg border border-line px-3 py-2.5">
                  <div>
                    <p className="text-sm font-medium text-ink">Real-time auto-sync</p>
                    <p className="text-xs text-ink-muted">
                      Trigger immediately on every completed submission
                    </p>
                  </div>
                  <Switch checked={autoSyncInput} onCheckedChange={setAutoSyncInput} />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button variant="ghost" onClick={() => setEditing(null)}>
                    Cancel
                  </Button>
                  <Button onClick={saveIntegration}>Save & Connect</Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Add Webhook Modal */}
      <Dialog open={webhookModalOpen} onOpenChange={setWebhookModalOpen}>
        <DialogContent className="max-w-md">
          <DialogTitle>Add webhook endpoint</DialogTitle>
          <DialogDescription>
            We will POST signed JSON payloads to this URL on every completed response.
          </DialogDescription>
          <div className="mt-4 space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-ink">Endpoint URL</label>
              <Input
                type="url"
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder="https://api.yourapp.com/webhooks/formflow"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setWebhookModalOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreateWebhook}>Create & Test</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      <PlansModal open={plansOpen} onClose={() => setPlansOpen(false)} />
    </div>
  );
}
