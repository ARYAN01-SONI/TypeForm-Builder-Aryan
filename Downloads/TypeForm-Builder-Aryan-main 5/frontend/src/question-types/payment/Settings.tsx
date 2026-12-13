"use client";

import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { NumberSetting } from "../shared/settings";
import type { SettingsProps } from "../types";
import type { PaymentProperties } from "./schema";

export function PaymentSettings({ question, onChange }: SettingsProps<PaymentProperties>) {
  return (
    <div className="space-y-4">
      <NumberSetting
        label="Amount"
        value={question.properties.amount ?? 29}
        onChange={(amount) => onChange({ amount: amount ?? 29 })}
        initial={29}
        min={1}
        max={100000}
      />
      <div className="space-y-1.5">
        <label className="block text-sm text-ink">Currency</label>
        <Select
          value={question.properties.currency ?? "USD"}
          onValueChange={(currency) => onChange({ currency })}
        >
          <SelectTrigger />
          <SelectContent>
            <SelectItem value="USD">USD ($)</SelectItem>
            <SelectItem value="INR">INR (₹)</SelectItem>
            <SelectItem value="EUR">EUR (€)</SelectItem>
            <SelectItem value="GBP">GBP (£)</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <label className="block text-sm text-ink">Line item label</label>
        <Input
          value={question.properties.description ?? "One-time payment"}
          onChange={(e) => onChange({ description: e.target.value })}
          placeholder="One-time payment"
        />
      </div>
    </div>
  );
}
