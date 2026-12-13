"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type IntegrationId =
  | "slack"
  | "google_sheets"
  | "notion"
  | "hubspot"
  | "discord"
  | "zapier"
  | "mailchimp"
  | "stripe";

export interface ConnectedIntegration {
  id: IntegrationId;
  enabled: boolean;
  target: string;
  accountLabel: string;
  autoSync: boolean;
  connectedAt: string;
  lastSyncedAt?: string;
  syncedCount: number;
}

export interface WebhookEndpoint {
  id: string;
  url: string;
  secret: string;
  events: string[];
  enabled: boolean;
  createdAt: string;
}

export interface DeliveryLog {
  id: string;
  targetName: string;
  event: string;
  status: number;
  latencyMs: number;
  timestamp: string;
  payloadPreview: string;
}

interface FormConnectState {
  integrations: Record<string, Record<string, ConnectedIntegration>>;
  webhooks: Record<string, WebhookEndpoint[]>;
  logs: Record<string, DeliveryLog[]>;
  connectIntegration: (
    formId: string,
    item: Omit<ConnectedIntegration, "connectedAt" | "syncedCount">,
  ) => void;
  toggleIntegration: (formId: string, id: IntegrationId) => void;
  disconnectIntegration: (formId: string, id: IntegrationId) => void;
  addWebhook: (formId: string, url: string, events: string[]) => WebhookEndpoint;
  toggleWebhook: (formId: string, webhookId: string) => void;
  removeWebhook: (formId: string, webhookId: string) => void;
  recordDelivery: (formId: string, log: Omit<DeliveryLog, "id" | "timestamp">) => void;
}

function randomSecret() {
  return `whsec_${Math.random().toString(36).slice(2, 10)}${Math.random().toString(36).slice(2, 10)}`;
}

export const useConnectStore = create<FormConnectState>()(
  persist(
    (set) => ({
      integrations: {},
      webhooks: {},
      logs: {},
      connectIntegration: (formId, item) =>
        set((state) => {
          const prev = state.integrations[formId] ?? {};
          const existing = prev[item.id];
          return {
            integrations: {
              ...state.integrations,
              [formId]: {
                ...prev,
                [item.id]: {
                  ...item,
                  connectedAt: existing?.connectedAt ?? new Date().toISOString(),
                  lastSyncedAt: new Date().toISOString(),
                  syncedCount: existing?.syncedCount ?? 0,
                },
              },
            },
          };
        }),
      toggleIntegration: (formId, id) =>
        set((state) => {
          const prev = state.integrations[formId] ?? {};
          const target = prev[id];
          if (!target) return state;
          return {
            integrations: {
              ...state.integrations,
              [formId]: {
                ...prev,
                [id]: { ...target, enabled: !target.enabled },
              },
            },
          };
        }),
      disconnectIntegration: (formId, id) =>
        set((state) => {
          const prev = { ...(state.integrations[formId] ?? {}) };
          delete prev[id];
          return {
            integrations: { ...state.integrations, [formId]: prev },
          };
        }),
      addWebhook: (formId, url, events) => {
        const hook: WebhookEndpoint = {
          id: `wh_${Date.now().toString(36)}`,
          url,
          secret: randomSecret(),
          events,
          enabled: true,
          createdAt: new Date().toISOString(),
        };
        set((state) => ({
          webhooks: {
            ...state.webhooks,
            [formId]: [hook, ...(state.webhooks[formId] ?? [])],
          },
        }));
        return hook;
      },
      toggleWebhook: (formId, webhookId) =>
        set((state) => ({
          webhooks: {
            ...state.webhooks,
            [formId]: (state.webhooks[formId] ?? []).map((w) =>
              w.id === webhookId ? { ...w, enabled: !w.enabled } : w,
            ),
          },
        })),
      removeWebhook: (formId, webhookId) =>
        set((state) => ({
          webhooks: {
            ...state.webhooks,
            [formId]: (state.webhooks[formId] ?? []).filter((w) => w.id !== webhookId),
          },
        })),
      recordDelivery: (formId, log) =>
        set((state) => {
          const entry: DeliveryLog = {
            ...log,
            id: `log_${Date.now().toString(36)}`,
            timestamp: new Date().toISOString(),
          };
          const prevIntegrations = state.integrations[formId] ?? {};
          return {
            logs: {
              ...state.logs,
              [formId]: [entry, ...(state.logs[formId] ?? [])].slice(0, 20),
            },
            integrations: {
              ...state.integrations,
              [formId]: prevIntegrations,
            },
          };
        }),
    }),
    { name: "formflow-connect-storage" },
  ),
);
