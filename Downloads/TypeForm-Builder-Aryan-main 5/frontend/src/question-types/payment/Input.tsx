"use client";

import {
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Lock,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { useState } from "react";
import { QrCodeSvg } from "@/components/common/qr-code";
import { cn } from "@/lib/utils";
import { SubmitRow } from "../shared/submit-row";
import type { InputProps } from "../types";
import type { PaymentProperties } from "./schema";

const CURRENCY_SYMBOL: Record<string, string> = {
  USD: "$",
  INR: "₹",
  EUR: "€",
  GBP: "£",
};

export function PaymentInput({
  question,
  value,
  onChange,
  onSubmit,
  mode,
  error,
}: InputProps<string, PaymentProperties>) {
  const amount = question.properties.amount ?? 29;
  const currency = question.properties.currency ?? "INR";
  const description = question.properties.description ?? "One-time payment";
  const symbol = CURRENCY_SYMBOL[currency] ?? `${currency} `;

  const [payMethod, setPayMethod] = useState<"paytm" | "card">("paytm");
  const [upiId, setUpiId] = useState("");
  const [receiverUpi, setReceiverUpi] = useState("formflow@paytm");
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvc, setCvc] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  const upiQuery = new URLSearchParams({
    pa: receiverUpi.trim() || "formflow@paytm",
    pn: "Formflow Checkout",
    am: amount.toFixed(2),
    cu: "INR",
    tn: description,
  }).toString();

  const openUpiApp = (scheme: "paytmmp" | "phonepe" | "tez") => {
    if (mode !== "live") return;
    window.location.href =
      scheme === "tez" ? `tez://upi/pay?${upiQuery}` : `${scheme}://pay?${upiQuery}`;
  };

  const formatCard = (val: string) =>
    val
      .replace(/\D/g, "")
      .slice(0, 16)
      .replace(/(.{4})/g, "$1 ")
      .trim();

  const formatExpiry = (val: string) => {
    const digits = val.replace(/\D/g, "").slice(0, 4);
    if (digits.length >= 3) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return digits;
  };

  const authorize = () => {
    if (mode !== "live") return;
    if (payMethod === "paytm") {
      if (!upiId.includes("@")) {
        setLocalError("Enter your Paytm / PhonePe UPI ID (e.g. name@paytm).");
        return;
      }
      setLocalError(null);
      const receipt = `Paid ${symbol}${amount.toFixed(2)} ${currency} via UPI (${upiId.trim()})`;
      onChange(receipt, { submit: true });
      return;
    }

    const digits = cardNumber.replace(/\s/g, "");
    if (digits.length < 12) {
      setLocalError("Enter a valid card number (at least 12 digits).");
      return;
    }
    if (expiry.length < 4 || cvc.length < 3) {
      setLocalError("Enter a valid expiry date and 3-digit CVC.");
      return;
    }
    setLocalError(null);
    const receipt = `Paid ${symbol}${amount.toFixed(2)} ${currency} · •••• ${digits.slice(-4)}`;
    onChange(receipt, { submit: true });
  };

  return (
    <div>
      <div className="max-w-lg rounded-xl border border-answer/25 bg-answer/5 p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between border-b border-answer/15 pb-3">
          <div>
            <p className="text-xs font-medium tracking-wider text-question/60 uppercase">
              {description}
            </p>
            <p className="mt-0.5 text-2xl font-bold text-question">
              {symbol}
              {amount.toFixed(2)}{" "}
              <span className="text-sm font-medium text-question/60">{currency}</span>
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-medium text-emerald-700">
            <Lock className="size-3" /> Secure checkout
          </span>
        </div>

        {value ? (
          <div className="flex items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-800">
            <span className="flex items-center gap-2 font-medium">
              <CheckCircle2 className="size-4 shrink-0" /> {value}
            </span>
            {mode === "live" && (
              <button
                type="button"
                onClick={() => onChange(undefined)}
                className="text-xs font-medium underline underline-offset-2 hover:opacity-80"
              >
                Change
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={mode !== "live"}
                onClick={() => {
                  setPayMethod("paytm");
                  setLocalError(null);
                }}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-semibold transition",
                  payMethod === "paytm"
                    ? "border-answer bg-answer/12 text-question"
                    : "border-answer/20 bg-form-bg text-question/70",
                )}
              >
                <Smartphone className="size-3.5" /> Paytm / PhonePe / UPI
              </button>
              <button
                type="button"
                disabled={mode !== "live"}
                onClick={() => {
                  setPayMethod("card");
                  setLocalError(null);
                }}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-semibold transition",
                  payMethod === "card"
                    ? "border-answer bg-answer/12 text-question"
                    : "border-answer/20 bg-form-bg text-question/70",
                )}
              >
                <CreditCard className="size-3.5" /> Debit / Credit Card
              </button>
            </div>

            {payMethod === "paytm" ? (
              <div className="space-y-3">
                {/* Direct UPI App Launchers */}
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    disabled={mode !== "live"}
                    onClick={() => openUpiApp("paytmmp")}
                    className="flex items-center justify-center gap-1 rounded-lg bg-[#00BAF2] py-2 text-xs font-semibold text-white hover:brightness-105 disabled:opacity-60"
                  >
                    Paytm <ExternalLink className="size-3" />
                  </button>
                  <button
                    type="button"
                    disabled={mode !== "live"}
                    onClick={() => openUpiApp("phonepe")}
                    className="flex items-center justify-center gap-1 rounded-lg bg-[#5F259F] py-2 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-60"
                  >
                    PhonePe <ExternalLink className="size-3" />
                  </button>
                  <button
                    type="button"
                    disabled={mode !== "live"}
                    onClick={() => openUpiApp("tez")}
                    className="flex items-center justify-center gap-1 rounded-lg bg-[#1A73E8] py-2 text-xs font-semibold text-white hover:brightness-110 disabled:opacity-60"
                  >
                    GPay <ExternalLink className="size-3" />
                  </button>
                </div>

                <div className="flex flex-col items-center gap-3 rounded-lg border border-answer/20 bg-form-bg p-3 sm:flex-row">
                  <div className="shrink-0">
                    <QrCodeSvg value={`upi://pay?${upiQuery}`} size={104} />
                  </div>
                  <div className="w-full space-y-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-question/70">
                        Your UPI ID (Debited)
                      </label>
                      <input
                        type="text"
                        readOnly={mode !== "live"}
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        placeholder="yourname@paytm"
                        className="h-9 w-full rounded-lg border border-answer/25 bg-form-bg px-2.5 text-xs text-question outline-none focus:border-answer"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-question/70">
                        Receiver UPI ID (for QR scan)
                      </label>
                      <input
                        type="text"
                        readOnly={mode !== "live"}
                        value={receiverUpi}
                        onChange={(e) => setReceiverUpi(e.target.value)}
                        placeholder="formflow@paytm"
                        className="h-9 w-full rounded-lg border border-answer/25 bg-form-bg px-2.5 text-xs text-question outline-none focus:border-answer"
                      />
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <>
                <div>
                  <label className="mb-1 block text-xs font-medium text-question/70">
                    Card number
                  </label>
                  <div className="relative">
                    <CreditCard className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-question/40" />
                    <input
                      type="text"
                      inputMode="numeric"
                      readOnly={mode !== "live"}
                      value={cardNumber}
                      onChange={(e) => setCardNumber(formatCard(e.target.value))}
                      placeholder="4242 4242 4242 4242"
                      className="h-10 w-full rounded-lg border border-answer/25 bg-form-bg pr-3 pl-9 text-sm text-question outline-none focus:border-answer focus:ring-2 focus:ring-answer/20"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-question/70">
                      Expiry
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      readOnly={mode !== "live"}
                      value={expiry}
                      onChange={(e) => setExpiry(formatExpiry(e.target.value))}
                      placeholder="MM/YY"
                      className="h-10 w-full rounded-lg border border-answer/25 bg-form-bg px-3 text-sm text-question outline-none focus:border-answer focus:ring-2 focus:ring-answer/20"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-question/70">CVC</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      readOnly={mode !== "live"}
                      maxLength={4}
                      value={cvc}
                      onChange={(e) => setCvc(e.target.value.replace(/\D/g, "").slice(0, 4))}
                      placeholder="123"
                      className="h-10 w-full rounded-lg border border-answer/25 bg-form-bg px-3 text-sm text-question outline-none focus:border-answer focus:ring-2 focus:ring-answer/20"
                    />
                  </div>
                </div>
              </>
            )}

            <p className="flex items-center gap-1.5 pt-1 text-[11px] text-question/60">
              <ShieldCheck className="size-3.5 text-answer" />
              Scan QR with Paytm/PhonePe or tap Paytm/PhonePe/GPay to pay directly
            </p>
          </div>
        )}
      </div>

      <SubmitRow
        onSubmit={value ? onSubmit : authorize}
        error={localError ?? error}
        interactive={mode === "live"}
      />
    </div>
  );
}
