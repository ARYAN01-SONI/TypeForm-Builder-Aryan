"use client";

import { useEffect, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export type OAuthProviderId =
  | "google"
  | "github"
  | "microsoft"
  | "slack"
  | "notion"
  | "google_sheets";

export interface LinkedAccount {
  provider: OAuthProviderId;
  label: string;
  handle: string;
  connected: boolean;
  scopes: string[];
  connectedAt?: string;
}

export interface ApiKeyItem {
  id: string;
  name: string;
  prefix: string;
  createdAt: string;
}

export interface AuthUser {
  name: string;
  email: string;
  role: string;
  workspaceName: string;
  isAuthenticated: boolean;
}

interface AuthState {
  user: AuthUser;
  linkedAccounts: LinkedAccount[];
  apiKeys: ApiKeyItem[];
  login: (email: string, name?: string) => void;
  signup: (name: string, email: string, role?: string) => void;
  loginWithProvider: (provider: "google" | "github" | "microsoft") => void;
  logout: () => void;
  updateProfile: (patch: Partial<Omit<AuthUser, "isAuthenticated">>) => void;
  connectLinkedAccount: (provider: OAuthProviderId, handle: string) => void;
  disconnectLinkedAccount: (provider: OAuthProviderId) => void;
  createApiKey: (name: string) => string;
  revokeApiKey: (id: string) => void;
}

export const DEFAULT_USER: AuthUser = {
  name: "Aryan Mehta",
  email: "aryan@formflow.dev",
  role: "Product Engineer",
  workspaceName: "Aryan's Workspace",
  isAuthenticated: true,
};

const DEFAULT_LINKED_ACCOUNTS: LinkedAccount[] = [
  {
    provider: "google",
    label: "Google",
    handle: "aryan.mehta@gmail.com",
    connected: true,
    scopes: ["openid", "profile", "email"],
    connectedAt: "2026-12-01T10:00:00.000Z",
  },
  {
    provider: "github",
    label: "GitHub",
    handle: "@aryan-mehta",
    connected: true,
    scopes: ["read:user", "user:email"],
    connectedAt: "2026-12-03T14:20:00.000Z",
  },
  {
    provider: "slack",
    label: "Slack",
    handle: "Aryan's HQ (#form-alerts)",
    connected: false,
    scopes: ["chat:write", "channels:read"],
  },
  {
    provider: "notion",
    label: "Notion",
    handle: "Product Ops Workspace",
    connected: false,
    scopes: ["read_content", "insert_content"],
  },
  {
    provider: "google_sheets",
    label: "Google Sheets",
    handle: "aryan.mehta@gmail.com",
    connected: false,
    scopes: ["spreadsheets", "drive.file"],
  },
  {
    provider: "microsoft",
    label: "Microsoft",
    handle: "aryan@contoso.onmicrosoft.com",
    connected: false,
    scopes: ["User.Read", "offline_access"],
  },
];

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: DEFAULT_USER,
      linkedAccounts: DEFAULT_LINKED_ACCOUNTS,
      apiKeys: [
        {
          id: "key_default",
          name: "Production Webhook Key",
          prefix: "ff_live_98a4••••e21c",
          createdAt: "2026-12-05T09:15:00.000Z",
        },
      ],
      login: (email, name) =>
        set((state) => {
          const cleanEmail = email.trim().toLowerCase();
          const derivedName =
            name?.trim() ||
            cleanEmail
              .split("@")[0]
              ?.replace(/[._-]+/g, " ")
              .replace(/\b\w/g, (c) => c.toUpperCase()) ||
            "Creator";
          const firstName = derivedName.split(" ")[0] || derivedName;
          return {
            user: {
              ...state.user,
              name: derivedName,
              email: cleanEmail,
              workspaceName: `${firstName}'s Workspace`,
              isAuthenticated: true,
            },
          };
        }),
      signup: (name, email, role = "Creator") =>
        set((state) => {
          const cleanName = name.trim();
          const cleanEmail = email.trim().toLowerCase();
          const firstName = cleanName.split(" ")[0] || cleanName;
          return {
            user: {
              ...state.user,
              name: cleanName,
              email: cleanEmail,
              role,
              workspaceName: `${firstName}'s Workspace`,
              isAuthenticated: true,
            },
          };
        }),
      loginWithProvider: (provider) =>
        set((state) => {
          const providerHandles: Record<
            typeof provider,
            { name: string; email: string; handle: string; workspaceName: string }
          > = {
            google: {
              name: "Google Workspace User",
              email: "google.user@formflow.dev",
              handle: "google.user@gmail.com",
              workspaceName: "Google Workspace",
            },
            github: {
              name: "GitHub Developer",
              email: "github.dev@formflow.dev",
              handle: "@github-dev",
              workspaceName: "GitHub Workspace",
            },
            microsoft: {
              name: "Microsoft 365 User",
              email: "microsoft.user@formflow.dev",
              handle: "user@contoso.onmicrosoft.com",
              workspaceName: "Microsoft Workspace",
            },
          };
          const profile = providerHandles[provider];
          return {
            user: {
              ...state.user,
              name: profile.name,
              email: profile.email,
              workspaceName: profile.workspaceName,
              isAuthenticated: true,
            },
            linkedAccounts: state.linkedAccounts.map((acc) =>
              acc.provider === provider
                ? {
                    ...acc,
                    connected: true,
                    handle: profile.handle,
                    connectedAt: new Date().toISOString(),
                  }
                : acc,
            ),
          };
        }),
      logout: () =>
        set((state) => ({
          user: { ...state.user, isAuthenticated: false },
        })),
      updateProfile: (patch) =>
        set((state) => ({
          user: { ...state.user, ...patch },
        })),
      connectLinkedAccount: (provider, handle) =>
        set((state) => ({
          linkedAccounts: state.linkedAccounts.map((acc) =>
            acc.provider === provider
              ? {
                  ...acc,
                  connected: true,
                  handle: handle.trim() || acc.handle,
                  connectedAt: new Date().toISOString(),
                }
              : acc,
          ),
        })),
      disconnectLinkedAccount: (provider) =>
        set((state) => ({
          linkedAccounts: state.linkedAccounts.map((acc) =>
            acc.provider === provider ? { ...acc, connected: false } : acc,
          ),
        })),
      createApiKey: (name) => {
        const raw = `ff_live_${Math.random().toString(36).slice(2, 10)}${Math.random().toString(36).slice(2, 10)}`;
        const item: ApiKeyItem = {
          id: `key_${Date.now().toString(36)}`,
          name: name.trim() || "Personal API Key",
          prefix: `${raw.slice(0, 12)}••••${raw.slice(-4)}`,
          createdAt: new Date().toISOString(),
        };
        set((state) => ({ apiKeys: [item, ...state.apiKeys] }));
        return raw;
      },
      revokeApiKey: (id) =>
        set((state) => ({
          apiKeys: state.apiKeys.filter((k) => k.id !== id),
        })),
    }),
    { name: "formflow-auth-storage" },
  ),
);

export function getInitials(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0]![0]}${parts[parts.length - 1]![0]}`.toUpperCase();
  }
  return (parts[0]?.slice(0, 2) ?? "AM").toUpperCase();
}

export function useHydrated() {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    setHydrated(true);
  }, []);
  return hydrated;
}
