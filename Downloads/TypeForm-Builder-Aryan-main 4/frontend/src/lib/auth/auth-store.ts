"use client";

import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface AuthUser {
  name: string;
  email: string;
  role: string;
  workspaceName: string;
  isAuthenticated: boolean;
}

interface AuthState {
  user: AuthUser;
  login: (email: string, name?: string) => void;
  signup: (name: string, email: string, role?: string) => void;
  loginWithProvider: (provider: "google" | "github" | "microsoft") => void;
  logout: () => void;
  updateProfile: (patch: Partial<Omit<AuthUser, "isAuthenticated">>) => void;
}

export const DEFAULT_USER: AuthUser = {
  name: "Aryan Mehta",
  email: "aryan@formflow.dev",
  role: "Product Engineer",
  workspaceName: "Aryan's Workspace",
  isAuthenticated: false,
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: DEFAULT_USER,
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
            { name: string; email: string; workspaceName: string }
          > = {
            google: {
              name: "Google Workspace User",
              email: "google.user@formflow.dev",
              workspaceName: "Google Workspace",
            },
            github: {
              name: "GitHub Developer",
              email: "github.dev@formflow.dev",
              workspaceName: "GitHub Workspace",
            },
            microsoft: {
              name: "Microsoft 365 User",
              email: "microsoft.user@formflow.dev",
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

const noSubscribe = () => () => {};

/** False during SSR and hydration, true afterwards (persisted stores are client-only). */
export function useHydrated() {
  return useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  );
}
