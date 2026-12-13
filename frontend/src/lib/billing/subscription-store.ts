"use client";

import { useEffect, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export type PlanId = "free" | "basic" | "plus" | "business";
export type PaymentMethod = "paytm_upi" | "gpay_upi" | "card";
export type Currency = "INR" | "USD";

export interface PlanDefinition {
  id: PlanId;
  name: string;
  tagline: string;
  monthlyInr: number;
  monthlyUsd: number;
  responseLimit: number;
  features: string[];
  popular?: boolean;
}

export const PLANS: PlanDefinition[] = [
  {
    id: "free",
    name: "Free",
    tagline: "For trying out Formflow",
    monthlyInr: 0,
    monthlyUsd: 0,
    responseLimit: 10,
    features: ["10 responses / month", "Unlimited forms & questions", "QR sharing & Voice Mode"],
  },
  {
    id: "basic",
    name: "Basic",
    tagline: "For individuals & creators",
    monthlyInr: 999,
    monthlyUsd: 19,
    responseLimit: 100,
    features: ["100 responses / month", "File uploads & custom themes", "Slack & Sheets sync"],
  },
  {
    id: "plus",
    name: "Plus",
    tagline: "For growing teams",
    monthlyInr: 2499,
    monthlyUsd: 39,
    responseLimit: 1000,
    popular: true,
    features: [
      "1,000 responses / month",
      "Remove Formflow branding",
      "Paytm & Card payment blocks",
      "Insights & drop-off funnel",
    ],
  },
  {
    id: "business",
    name: "Business",
    tagline: "For scale & research teams",
    monthlyInr: 4999,
    monthlyUsd: 79,
    responseLimit: 10000,
    features: [
      "10,000 responses / month",
      "Priority AI Form Generator",
      "Signed webhooks & API keys",
      "Dedicated Research Flow",
    ],
  },
];

export interface BillingTransaction {
  id: string;
  planName: string;
  amountLabel: string;
  method: PaymentMethod;
  debitedAccount: string;
  merchant: string;
  date: string;
  status: "Success";
}

interface SubscriptionState {
  activePlanId: PlanId;
  billingCycle: "monthly" | "yearly";
  currency: Currency;
  payerUpiId: string;
  payerPhone: string;
  cardLast4: string;
  transactions: BillingTransaction[];
  setBillingCycle: (cycle: "monthly" | "yearly") => void;
  setCurrency: (currency: Currency) => void;
  setPayerDetails: (details: Partial<Pick<SubscriptionState, "payerUpiId" | "payerPhone" | "cardLast4">>) => void;
  upgradePlan: (opts: {
    planId: PlanId;
    method: PaymentMethod;
    debitedAccount: string;
    amountLabel: string;
  }) => BillingTransaction;
}

export const useSubscriptionStore = create<SubscriptionState>()(
  persist(
    (set) => ({
      activePlanId: "free",
      billingCycle: "monthly",
      currency: "INR",
      payerUpiId: "anilsoni@paytm",
      payerPhone: "+91 98765 43210",
      cardLast4: "4242",
      transactions: [],
      setBillingCycle: (billingCycle) => set({ billingCycle }),
      setCurrency: (currency) => set({ currency }),
      setPayerDetails: (details) => set((s) => ({ ...s, ...details })),
      upgradePlan: ({ planId, method, debitedAccount, amountLabel }) => {
        const plan = PLANS.find((p) => p.id === planId) ?? PLANS[0]!;
        const txn: BillingTransaction = {
          id: `TXN_PAYTM_${Math.random().toString(36).slice(2, 10).toUpperCase()}`,
          planName: plan.name,
          amountLabel,
          method,
          debitedAccount,
          merchant: "Formflow Technologies Pvt Ltd (formflow@paytm)",
          date: new Date().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }),
          status: "Success",
        };
        set((s) => ({
          activePlanId: planId,
          transactions: [txn, ...s.transactions],
        }));
        return txn;
      },
    }),
    { name: "formflow-subscription-storage" },
  ),
);

export function getActivePlan(planId: PlanId): PlanDefinition {
  return PLANS.find((p) => p.id === planId) ?? PLANS[0]!;
}

export function useIsPro() {
  const activePlanId = useSubscriptionStore((s) => s.activePlanId);
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    setHydrated(true);
  }, []);
  return {
    isPro: hydrated && activePlanId !== "free",
    activePlanId: hydrated ? activePlanId : ("free" as PlanId),
    hydrated,
  };
}
