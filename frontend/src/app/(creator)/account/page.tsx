"use client";

import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  KeyRound,
  Link2,
  Plus,
  ShieldCheck,
  Trash2,
  UserCheck,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Logo } from "@/components/common/logo";
import { UserAvatar } from "@/components/common/user-avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  DEFAULT_USER,
  getInitials,
  useAuthStore,
  useHydrated,
  type LinkedAccount,
  type OAuthProviderId,
} from "@/lib/auth/auth-store";
import { cn } from "@/lib/utils";

export default function AccountPage() {
  const hydrated = useHydrated();
  const {
    user: rawUser,
    linkedAccounts,
    apiKeys,
    updateProfile,
    connectLinkedAccount,
    disconnectLinkedAccount,
    createApiKey,
    revokeApiKey,
  } = useAuthStore();
  const user = hydrated ? rawUser : DEFAULT_USER;

  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [role, setRole] = useState(user.role);
  const [workspaceName, setWorkspaceName] = useState(user.workspaceName);

  useEffect(() => {
    if (!hydrated) return;
    setName(rawUser.name);
    setEmail(rawUser.email);
    setRole(rawUser.role);
    setWorkspaceName(rawUser.workspaceName);
  }, [hydrated, rawUser.name, rawUser.email, rawUser.role, rawUser.workspaceName]);

  const [linking, setLinking] = useState<LinkedAccount | null>(null);
  const [handleInput, setHandleInput] = useState("");
  const [keyName, setKeyName] = useState("");
  const [revealedKey, setRevealedKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);

  const saveProfile = () => {
    if (!name.trim() || !email.trim()) {
      toast.error("Name and email are required.");
      return;
    }
    updateProfile({
      name: name.trim(),
      email: email.trim(),
      role: role.trim(),
      workspaceName: workspaceName.trim(),
    });
    toast.success("Profile updated");
  };

  const openLinkModal = (acc: LinkedAccount) => {
    setLinking(acc);
    setHandleInput(acc.handle);
  };

  const confirmLink = (provider: OAuthProviderId) => {
    connectLinkedAccount(provider, handleInput);
    toast.success(`${linking?.label} account linked`);
    setLinking(null);
  };

  const handleCreateKey = () => {
    const raw = createApiKey(keyName || "Personal API Key");
    setRevealedKey(raw);
    setKeyName("");
    toast.success("API key generated");
  };

  return (
    <div className="min-h-dvh bg-canvas">
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-line bg-panel px-4 sm:px-6">
        <div className="flex items-center gap-4">
          <Link href="/workspace" aria-label="Workspace">
            <Logo />
          </Link>
          <Link
            href="/workspace"
            className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-ink-muted hover:bg-canvas hover:text-ink"
          >
            <ArrowLeft className="size-3.5" /> Back to workspace
          </Link>
        </div>
        <UserAvatar />
      </header>

      <main className="mx-auto max-w-4xl space-y-8 px-4 py-10 sm:px-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            Account &amp; Linked Accounts
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Manage your creator profile, connected OAuth providers, and personal API keys.
          </p>
        </div>

        {/* Profile Section */}
        <section className="rounded-2xl border border-line bg-panel p-6">
          <div className="flex items-center gap-4 border-b border-line pb-5">
            <div className="grid size-14 shrink-0 place-items-center rounded-full bg-ink text-lg font-semibold text-white">
              {getInitials(user.name)}
            </div>
            <div>
              <h2 className="text-base font-semibold text-ink">{user.name}</h2>
              <p className="text-sm text-ink-muted">
                {user.email} · {user.role}
              </p>
            </div>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-ink">Full name</label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-ink">Email</label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-ink">Role / Title</label>
              <Input value={role} onChange={(e) => setRole(e.target.value)} />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-ink">Workspace name</label>
              <Input value={workspaceName} onChange={(e) => setWorkspaceName(e.target.value)} />
            </div>
          </div>
          <div className="mt-5 flex justify-end">
            <Button onClick={saveProfile}>
              <UserCheck className="size-4" /> Save profile
            </Button>
          </div>
        </section>

        {/* Linked Accounts Section */}
        <section className="rounded-2xl border border-line bg-panel p-6">
          <div className="flex items-center justify-between border-b border-line pb-4">
            <div className="flex items-center gap-2.5">
              <div className="grid size-9 place-items-center rounded-xl bg-answer/10 text-answer">
                <Link2 className="size-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-ink">Linked Accounts</h2>
                <p className="text-xs text-ink-muted">
                  Connect third-party accounts for 1-click sign-in and automated form syncing.
                </p>
              </div>
            </div>
            <span className="rounded-full bg-emerald-500/12 px-3 py-1 text-xs font-medium text-emerald-700">
              {linkedAccounts.filter((a) => a.connected).length} connected
            </span>
          </div>

          <ul className="divide-y divide-line">
            {linkedAccounts.map((acc) => (
              <li
                key={acc.provider}
                className="flex flex-wrap items-center justify-between gap-4 py-4"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-ink">{acc.label}</span>
                    {acc.connected ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                        <CheckCircle2 className="size-3" /> Connected
                      </span>
                    ) : (
                      <span className="rounded-full bg-canvas px-2 py-0.5 text-[11px] font-medium text-ink-muted">
                        Not linked
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-ink-muted">
                    {acc.connected
                      ? `Linked as ${acc.handle}`
                      : `Scopes: ${acc.scopes.join(", ")}`}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {acc.connected ? (
                    <>
                      <Button variant="secondary" size="sm" onClick={() => openLinkModal(acc)}>
                        Update
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          disconnectLinkedAccount(acc.provider);
                          toast.success(`${acc.label} unlinked`);
                        }}
                        className="text-danger hover:bg-error-bg hover:text-danger"
                      >
                        Unlink
                      </Button>
                    </>
                  ) : (
                    <Button size="sm" onClick={() => openLinkModal(acc)}>
                      Link {acc.label}
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Personal API Keys */}
        <section className="rounded-2xl border border-line bg-panel p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
            <div className="flex items-center gap-2.5">
              <div className="grid size-9 place-items-center rounded-xl bg-ink text-white">
                <KeyRound className="size-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-ink">Personal API Keys</h2>
                <p className="text-xs text-ink-muted">
                  Authenticate headless submissions and read form analytics via REST.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Input
                value={keyName}
                onChange={(e) => setKeyName(e.target.value)}
                placeholder="Key label (e.g. CI/CD)"
                className="h-9 w-48"
              />
              <Button size="sm" onClick={handleCreateKey}>
                <Plus className="size-4" /> Generate
              </Button>
            </div>
          </div>

          {revealedKey && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs">
              <div>
                <p className="font-semibold text-emerald-900">
                  Copy your new API key now — it won&apos;t be shown again:
                </p>
                <code className="mt-1 block font-mono text-emerald-800">{revealedKey}</code>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  void navigator.clipboard?.writeText(revealedKey);
                  setCopiedKey(true);
                  setTimeout(() => setCopiedKey(false), 1500);
                }}
              >
                {copiedKey ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                {copiedKey ? "Copied" : "Copy"}
              </Button>
            </div>
          )}

          <ul className="mt-4 divide-y divide-line">
            {apiKeys.map((k) => (
              <li key={k.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                <div>
                  <p className="font-medium text-ink">{k.name}</p>
                  <code className="text-xs text-ink-muted">{k.prefix}</code>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    revokeApiKey(k.id);
                    toast.success("API key revoked");
                  }}
                  className={cn(
                    "rounded-md p-2 text-ink-subtle transition-colors hover:bg-error-bg hover:text-danger",
                  )}
                  aria-label={`Revoke ${k.name}`}
                >
                  <Trash2 className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      </main>

      {/* OAuth Link Account Modal */}
      <Dialog open={linking !== null} onOpenChange={(open) => !open && setLinking(null)}>
        <DialogContent className="max-w-md">
          {linking && (
            <>
              <DialogTitle>Authorize {linking.label}</DialogTitle>
              <DialogDescription>
                Grant Formflow access to link your {linking.label} account.
              </DialogDescription>
              <div className="mt-4 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-ink">
                    Account email or workspace handle
                  </label>
                  <Input
                    value={handleInput}
                    onChange={(e) => setHandleInput(e.target.value)}
                    placeholder={linking.handle}
                  />
                </div>
                <div className="rounded-xl border border-line bg-canvas p-3 text-xs text-ink-muted">
                  <p className="mb-1.5 flex items-center gap-1.5 font-medium text-ink">
                    <ShieldCheck className="size-3.5 text-emerald-600" /> Requested OAuth scopes
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {linking.scopes.map((scope) => (
                      <code key={scope} className="rounded bg-panel px-2 py-0.5 text-[11px]">
                        {scope}
                      </code>
                    ))}
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="ghost" onClick={() => setLinking(null)}>
                    Cancel
                  </Button>
                  <Button onClick={() => confirmLink(linking.provider)}>
                    Authorize &amp; Link
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
