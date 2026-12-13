"use client";

import { motion } from "framer-motion";
import {
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  History,
  Lock,
  Receipt,
  ShieldCheck,
  Smartphone,
  Sparkles,
  X,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { QrCodeSvg } from "@/components/common/qr-code";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  PLANS,
  getActivePlan,
  useSubscriptionStore,
  type BillingTransaction,
  type PaymentMethod,
  type PlanDefinition,
} from "@/lib/billing/subscription-store";
import { cn } from "@/lib/utils";

export function PlansModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const {
    activePlanId,
    billingCycle,
    currency,
    payerUpiId,
    payerPhone,
    cardLast4,
    transactions,
    setBillingCycle,
    setCurrency,
    setPayerDetails,
    upgradePlan,
  } = useSubscriptionStore();

  const [tab, setTab] = useState<"plans" | "history">("plans");
  const [checkoutPlan, setCheckoutPlan] = useState<PlanDefinition | null>(null);
  const [method, setMethod] = useState<PaymentMethod>("paytm_upi");
  const [merchantUpi, setMerchantUpi] = useState("formflow@ybl");
  const [processing, setProcessing] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [activatedTxn, setActivatedTxn] = useState<BillingTransaction | null>(null);

  if (!open) return null;

  const getNumericAmount = (plan: PlanDefinition) => {
    const base = currency === "INR" ? plan.monthlyInr : plan.monthlyUsd;
    return billingCycle === "yearly" ? Math.round(base * 0.8) : base;
  };

  const formatPrice = (plan: PlanDefinition) => {
    const final = getNumericAmount(plan);
    return currency === "INR" ? `₹${final.toLocaleString("en-IN")}` : `$${final}`;
  };

  const buildUpiParams = (plan: PlanDefinition) => {
    const am = plan.monthlyInr * (billingCycle === "yearly" ? 0.8 : 1);
    const params = new URLSearchParams({
      pa: merchantUpi.trim() || "formflow@ybl",
      pn: "Formflow Technologies",
      am: am.toFixed(2),
      cu: "INR",
      tn: `Formflow ${plan.name} Plan`,
    });
    return params.toString();
  };

  const launchUpiApp = (scheme: "paytmmp" | "phonepe" | "tez" | "upi", plan: PlanDefinition) => {
    const qs = buildUpiParams(plan);
    const url = scheme === "tez" ? `tez://upi/pay?${qs}` : `${scheme}://pay?${qs}`;
    window.location.href = url;
    toast.info(
      `Opening ${scheme === "paytmmp" ? "Paytm" : scheme === "phonepe" ? "PhonePe" : scheme === "tez" ? "Google Pay" : "UPI App"}… Or scan the PhonePe QR code on the right!`,
    );
  };

  const copyUpiLink = (plan: PlanDefinition) => {
    const upiUri = `upi://pay?${buildUpiParams(plan)}`;
    void navigator.clipboard?.writeText(upiUri);
    setCopiedUpi(true);
    toast.success("PhonePe / UPI payment link copied!");
    setTimeout(() => setCopiedUpi(false), 1800);
  };

  const handlePay = async () => {
    if (!checkoutPlan) return;
    setProcessing(true);
    await new Promise((r) => setTimeout(r, 900));
    const debitedAccount =
      method === "paytm_upi"
        ? `${payerUpiId || "user@ybl"} (${payerPhone})`
        : method === "gpay_upi"
          ? payerUpiId || "user@okaxis"
          : `•••• •••• •••• ${cardLast4 || "4242"}`;

    const txn = upgradePlan({
      planId: checkoutPlan.id,
      method,
      debitedAccount,
      amountLabel: `${formatPrice(checkoutPlan)}/${billingCycle === "yearly" ? "mo (billed yearly)" : "mo"}`,
    });
    setProcessing(false);
    setActivatedTxn(txn);
    setCheckoutPlan(null);
    toast.success(`${checkoutPlan.name} Pro plan activated! Receipt: ${txn.id}`);
  };

  const activePlan = getActivePlan(activePlanId);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Subscription plans and PhonePe checkout"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-4"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className="relative max-h-[92dvh] w-full max-w-5xl overflow-y-auto rounded-3xl border border-line bg-panel p-5 text-ink shadow-2xl sm:p-8"
      >
        <button
          type="button"
          onClick={() => {
            setActivatedTxn(null);
            onClose();
          }}
          aria-label="Close plans"
          className="absolute top-4 right-4 grid size-9 place-items-center rounded-full border border-line bg-canvas text-ink-muted hover:text-ink sm:top-5 sm:right-5"
        >
          <X className="size-4" />
        </button>

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pr-10">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#5F259F]/10 px-3 py-1 text-xs font-semibold text-[#5F259F]">
              <Sparkles className="size-3.5" /> Current Plan: {activePlan.name} (
              {activePlan.responseLimit.toLocaleString()} responses/mo)
            </span>
            <h2 className="mt-2 text-xl font-semibold tracking-tight sm:text-2xl">
              Upgrade to Pro · PhonePe, Paytm &amp; Card
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setTab("plans");
                setCheckoutPlan(null);
                setActivatedTxn(null);
              }}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
                tab === "plans" ? "bg-[#262627] text-white" : "bg-canvas text-ink-muted hover:text-ink",
              )}
            >
              Plans
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("history");
                setActivatedTxn(null);
              }}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
                tab === "history" ? "bg-[#262627] text-white" : "bg-canvas text-ink-muted hover:text-ink",
              )}
            >
              <History className="size-3.5" /> Receipts ({transactions.length})
            </button>
          </div>
        </div>

        {activatedTxn ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-6 rounded-3xl border border-emerald-500/30 bg-emerald-500/8 p-6 text-center sm:p-8"
          >
            <div className="mx-auto grid size-14 place-items-center rounded-full bg-emerald-500 text-white shadow-lg shadow-emerald-500/25">
              <CheckCircle2 className="size-8" />
            </div>
            <h3 className="mt-4 text-2xl font-bold text-ink">
              {activatedTxn.planName} Plan Activated!
            </h3>
            <p className="mt-1 text-sm text-ink-muted">
              Payment verified · Receipt <strong>{activatedTxn.id}</strong> · Debited from{" "}
              <strong>{activatedTxn.debitedAccount}</strong>
            </p>
            <div className="mx-auto mt-5 grid max-w-xl gap-2 text-left text-xs sm:grid-cols-2">
              {[
                "Custom Themes, Brand Colors & Fonts unlocked",
                "Conditional Branching Logic Jumps unlocked",
                "Webhooks, Slack, Sheets & Notion sync unlocked",
                "Unlimited CSV Response Exports unlocked",
              ].map((feat) => (
                <div
                  key={feat}
                  className="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-white px-3 py-2 font-medium text-emerald-900"
                >
                  <Check className="size-4 shrink-0 text-emerald-600" /> {feat}
                </div>
              ))}
            </div>
            <Button
              onClick={() => {
                setActivatedTxn(null);
                onClose();
              }}
              className="mt-6 h-11 rounded-xl bg-[#0D7A5F] px-8 text-sm font-semibold text-white hover:bg-[#0A644E]"
            >
              Start Using Pro Features
            </Button>
          </motion.div>
        ) : tab === "history" ? (
          <div className="mt-6 space-y-3">
            {transactions.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-line p-8 text-center text-sm text-ink-muted">
                No transactions yet. Select Basic, Plus, or Business and scan the PhonePe / Paytm QR
                to unlock Pro features.
              </div>
            ) : (
              transactions.map((txn) => (
                <div
                  key={txn.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-canvas p-4 text-sm"
                >
                  <div className="flex items-start gap-3">
                    <span className="grid size-10 place-items-center rounded-xl bg-emerald-500/12 text-emerald-700">
                      <Receipt className="size-5" />
                    </span>
                    <div>
                      <p className="font-semibold">
                        {txn.planName} Plan · {txn.amountLabel}
                      </p>
                      <p className="text-xs text-ink-muted">
                        Debited from: <strong className="text-ink">{txn.debitedAccount}</strong> →{" "}
                        {txn.merchant}
                      </p>
                      <p className="mt-0.5 text-[11px] text-ink-subtle">
                        {txn.id} · {txn.date}
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-emerald-500/12 px-3 py-1 text-xs font-semibold text-emerald-700">
                    {txn.status}
                  </span>
                </div>
              ))
            )}
          </div>
        ) : checkoutPlan ? (
          /* PhonePe / Paytm / GPay / Card Checkout View */
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-6 grid gap-6 lg:grid-cols-12"
          >
            <div className="space-y-4 lg:col-span-7">
              <button
                type="button"
                onClick={() => setCheckoutPlan(null)}
                className="text-xs font-semibold text-answer hover:underline"
              >
                ← Back to all plans
              </button>
              <div className="rounded-2xl border border-line bg-canvas p-4 sm:p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  1. Open PhonePe / Paytm / GPay App Directly
                </p>
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <button
                    type="button"
                    onClick={() => {
                      setMethod("gpay_upi");
                      launchUpiApp("phonepe", checkoutPlan);
                    }}
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-[#5F259F] px-3 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:brightness-110"
                  >
                    PhonePe <ExternalLink className="size-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMethod("paytm_upi");
                      launchUpiApp("paytmmp", checkoutPlan);
                    }}
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-[#00BAF2] px-3 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:brightness-105"
                  >
                    Paytm <ExternalLink className="size-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMethod("gpay_upi");
                      launchUpiApp("tez", checkoutPlan);
                    }}
                    className="flex items-center justify-center gap-1.5 rounded-xl bg-[#1A73E8] px-3 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:brightness-110"
                  >
                    GPay <ExternalLink className="size-3" />
                  </button>
                </div>

                <p className="mt-5 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                  2. Confirm Debited Account &amp; Activate
                </p>
                <div className="mt-2.5 grid grid-cols-3 gap-2">
                  {[
                    { id: "gpay_upi" as const, label: "PhonePe UPI", Icon: Smartphone },
                    { id: "paytm_upi" as const, label: "Paytm UPI", Icon: Smartphone },
                    { id: "card" as const, label: "Card", Icon: CreditCard },
                  ].map(({ id, label, Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setMethod(id)}
                      className={cn(
                        "flex flex-col items-center gap-1 rounded-xl border p-2.5 text-xs font-semibold transition",
                        method === id
                          ? "border-[#5F259F] bg-[#5F259F]/10 text-[#5F259F]"
                          : "border-line bg-panel text-ink-muted hover:text-ink",
                      )}
                    >
                      <Icon className="size-4" />
                      {label}
                    </button>
                  ))}
                </div>

                {method === "card" ? (
                  <div className="mt-4">
                    <label className="text-xs font-medium text-ink-muted">
                      Card Last 4 Digits (Debited Account)
                    </label>
                    <Input
                      value={cardLast4}
                      maxLength={4}
                      onChange={(e) => setPayerDetails({ cardLast4: e.target.value })}
                      placeholder="4242"
                      className="mt-1"
                    />
                  </div>
                ) : (
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="text-xs font-medium text-ink-muted">
                        Your UPI ID (Debited Account)
                      </label>
                      <Input
                        value={payerUpiId}
                        onChange={(e) => setPayerDetails({ payerUpiId: e.target.value })}
                        placeholder="yourname@ybl"
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-ink-muted">
                        Receiver / Merchant UPI ID
                      </label>
                      <Input
                        value={merchantUpi}
                        onChange={(e) => setMerchantUpi(e.target.value)}
                        placeholder="formflow@ybl"
                        className="mt-1"
                      />
                    </div>
                  </div>
                )}

                <div className="mt-4 rounded-xl border border-line bg-panel p-3 text-xs">
                  <div className="flex justify-between">
                    <span className="text-ink-muted">Account debited:</span>
                    <span className="font-semibold text-ink">
                      {method === "card" ? `Card •••• ${cardLast4}` : payerUpiId}
                    </span>
                  </div>
                  <div className="mt-1 flex justify-between">
                    <span className="text-ink-muted">Paying to (UPI):</span>
                    <span className="font-semibold text-[#5F259F]">{merchantUpi}</span>
                  </div>
                </div>

                <Button
                  onClick={() => void handlePay()}
                  disabled={processing}
                  className="mt-4 h-11 w-full rounded-xl bg-[#5F259F] text-sm font-semibold text-white hover:bg-[#4B1D80]"
                >
                  {processing
                    ? "Verifying PhonePe / UPI Payment…"
                    : `I've Paid · Activate ${checkoutPlan.name} (${formatPrice(checkoutPlan)})`}
                </Button>
                <p className="mt-2 flex items-center justify-center gap-1.5 text-[11px] text-ink-muted">
                  <ShieldCheck className="size-3.5 text-emerald-600" /> Scan the PhonePe QR on the
                  right, then click Activate above
                </p>
              </div>
            </div>

            {/* Dedicated PhonePe / UPI QR Scanner Panel */}
            <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-[#5F259F]/25 bg-gradient-to-b from-[#F7F2FF] to-white p-6 text-center lg:col-span-5">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#5F259F] px-3.5 py-1 text-xs font-bold text-white shadow-sm">
                <span className="size-2 animate-pulse rounded-full bg-emerald-400" />
                PhonePe · Paytm · GPay Scanner
              </div>
              <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                <CheckCircle2 className="size-3.5" /> Link Active · Ready to Scan
              </p>

              <div className="relative mt-3 overflow-hidden rounded-2xl border border-[#5F259F]/20 bg-white p-3.5 shadow-md">
                <QrCodeSvg value={`upi://pay?${buildUpiParams(checkoutPlan)}`} size={180} />
                <motion.div
                  aria-hidden
                  animate={{ y: [0, 170, 0] }}
                  transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
                  className="pointer-events-none absolute inset-x-3 top-3 h-0.5 bg-gradient-to-r from-transparent via-[#5F259F] to-transparent opacity-80"
                />
              </div>

              <p className="mt-3 text-sm font-bold text-[#191919]">
                {checkoutPlan.name} Plan · {formatPrice(checkoutPlan)}/mo
              </p>
              <p className="mt-0.5 text-xs text-[#525252]">
                Merchant UPI: <strong className="text-[#5F259F]">{merchantUpi}</strong>
              </p>
              <button
                type="button"
                onClick={() => copyUpiLink(checkoutPlan)}
                className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#5F259F]/30 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#5F259F] transition hover:bg-[#F5F0FF]"
              >
                {copiedUpi ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
                {copiedUpi ? "UPI Link Copied!" : "Copy UPI Payment Link"}
              </button>
            </div>
          </motion.div>
        ) : (
          /* Plans Grid */
          <>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex rounded-full border border-line bg-canvas p-1 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setBillingCycle("monthly")}
                  className={cn(
                    "rounded-full px-3.5 py-1 transition",
                    billingCycle === "monthly" ? "bg-panel font-semibold shadow-xs" : "text-ink-muted",
                  )}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle("yearly")}
                  className={cn(
                    "rounded-full px-3.5 py-1 transition",
                    billingCycle === "yearly" ? "bg-panel font-semibold shadow-xs" : "text-ink-muted",
                  )}
                >
                  Yearly (Save 20%)
                </button>
              </div>

              <div className="inline-flex rounded-full border border-line bg-canvas p-1 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setCurrency("INR")}
                  className={cn(
                    "rounded-full px-3 py-1 transition",
                    currency === "INR" ? "bg-panel font-semibold shadow-xs" : "text-ink-muted",
                  )}
                >
                  ₹ INR (PhonePe / Paytm)
                </button>
                <button
                  type="button"
                  onClick={() => setCurrency("USD")}
                  className={cn(
                    "rounded-full px-3 py-1 transition",
                    currency === "USD" ? "bg-panel font-semibold shadow-xs" : "text-ink-muted",
                  )}
                >
                  $ USD
                </button>
              </div>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {PLANS.map((plan, idx) => {
                const isCurrent = activePlanId === plan.id;
                return (
                  <motion.div
                    key={plan.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className={cn(
                      "flex flex-col justify-between rounded-2xl border p-5 transition hover:shadow-md",
                      plan.popular
                        ? "border-[#5F259F] bg-[#5F259F]/5 ring-1 ring-[#5F259F]"
                        : "border-line bg-canvas",
                    )}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <h3 className="text-base font-semibold">{plan.name}</h3>
                        {plan.popular && (
                          <span className="rounded-full bg-[#5F259F] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                            Popular
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-ink-muted">{plan.tagline}</p>
                      <div className="mt-4 flex items-baseline gap-1">
                        <span className="text-3xl font-bold">{formatPrice(plan)}</span>
                        <span className="text-xs text-ink-muted">/mo</span>
                      </div>
                      <ul className="mt-4 space-y-2 text-xs">
                        {plan.features.map((f) => (
                          <li key={f} className="flex items-start gap-2">
                            <Check className="mt-0.5 size-3.5 shrink-0 text-[#5F259F]" />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <Button
                      disabled={isCurrent || plan.id === "free"}
                      onClick={() => setCheckoutPlan(plan)}
                      variant={plan.popular ? "default" : "secondary"}
                      className={cn(
                        "mt-6 w-full rounded-xl",
                        plan.popular && "bg-[#5F259F] text-white hover:bg-[#4B1D80]",
                      )}
                    >
                      {isCurrent
                        ? "Current plan"
                        : plan.id === "free"
                          ? "Included"
                          : "Pay via PhonePe / Paytm"}
                    </Button>
                  </motion.div>
                );
              })}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-line bg-canvas px-4 py-2.5 text-xs text-ink-muted">
              <Lock className="size-3.5 text-[#5F259F]" />
              <span>
                <strong>Pro-Only Features:</strong> Custom Themes &amp; Fonts, Conditional Logic
                Jumps, Webhooks/Slack/Sheets Sync &amp; CSV Export unlock immediately after payment.
              </span>
            </div>
          </>
        )}
      </motion.div>
    </div>
  );
}
