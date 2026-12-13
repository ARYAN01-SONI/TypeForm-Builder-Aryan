"use client";

import { ArrowLeft, UserCheck } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Logo } from "@/components/common/logo";
import { UserAvatar } from "@/components/common/user-avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DEFAULT_USER, getInitials, useAuthStore, useHydrated } from "@/lib/auth/auth-store";

export default function AccountPage() {
  const hydrated = useHydrated();
  const { user: rawUser, updateProfile } = useAuthStore();
  const user = hydrated ? rawUser : DEFAULT_USER;

  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [role, setRole] = useState(user.role);
  const [workspaceName, setWorkspaceName] = useState(user.workspaceName);

  useEffect(() => {
    if (!hydrated) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- prefill from the persisted profile
    setName(rawUser.name);
    setEmail(rawUser.email);
    setRole(rawUser.role);
    setWorkspaceName(rawUser.workspaceName);
  }, [hydrated, rawUser.name, rawUser.email, rawUser.role, rawUser.workspaceName]);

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
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Account</h1>
          <p className="mt-1 text-sm text-ink-muted">Manage your creator profile.</p>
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
      </main>
    </div>
  );
}
