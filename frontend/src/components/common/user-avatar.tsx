"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Home, LayoutGrid, Link2, LogIn, LogOut, Settings, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DEFAULT_USER, getInitials, useAuthStore, useHydrated } from "@/lib/auth/auth-store";

export function UserAvatar() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const hydrated = useHydrated();
  const rawUser = useAuthStore((s) => s.user);
  const user = hydrated ? rawUser : DEFAULT_USER;
  const linkedAccounts = useAuthStore((s) => s.linkedAccounts);
  const logout = useAuthStore((s) => s.logout);
  const connectedCount = linkedAccounts.filter((a) => a.connected).length;

  if (!user.isAuthenticated) {
    return (
      <Link
        href="/login"
        className="inline-flex h-8 items-center gap-1.5 rounded-full bg-ink px-3.5 text-xs font-medium text-white transition hover:bg-primary-hover"
      >
        <LogIn className="size-3.5" /> Sign in
      </Link>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="grid size-8 shrink-0 place-items-center rounded-full bg-ink text-xs font-semibold text-white ring-2 ring-transparent transition hover:ring-ink/20 focus-visible:outline-none focus-visible:ring-answer/40"
          title={`${user.name} (${user.email})`}
          aria-label="Account menu"
        >
          {getInitials(user.name)}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64 p-1.5">
        <div className="px-2.5 py-2">
          <div className="flex items-center gap-2.5">
            <div className="grid size-9 shrink-0 place-items-center rounded-full bg-ink text-xs font-semibold text-white">
              {getInitials(user.name)}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
              <p className="truncate text-xs text-ink-muted">{user.email}</p>
            </div>
          </div>
          <div className="mt-2.5 flex items-center gap-1.5 rounded-md bg-canvas px-2 py-1 text-[11px] text-ink-muted">
            <ShieldCheck className="size-3.5 text-emerald-600" />
            <span>
              {connectedCount} linked {connectedCount === 1 ? "account" : "accounts"} active
            </span>
          </div>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/workspace" className="flex items-center gap-2">
            <LayoutGrid className="size-4 text-ink-muted" /> My workspace
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/account" className="flex items-center gap-2">
            <Link2 className="size-4 text-ink-muted" /> Linked accounts & profile
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/account" className="flex items-center gap-2">
            <Settings className="size-4 text-ink-muted" /> API keys & security
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/" className="flex items-center gap-2">
            <Home className="size-4 text-ink-muted" /> Landing page
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() => {
            logout();
            queryClient.clear();
            toast.success("Signed out");
            router.push("/login");
          }}
          className="flex items-center gap-2 text-danger focus:text-danger"
        >
          <LogOut className="size-4" /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
