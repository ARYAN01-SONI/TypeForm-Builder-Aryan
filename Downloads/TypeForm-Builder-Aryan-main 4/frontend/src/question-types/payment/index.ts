import { CreditCard } from "lucide-react";
import type { QuestionTypeDefinition } from "../types";
import { PaymentInput } from "./Input";
import { schema, type PaymentProperties } from "./schema";

export const payment: QuestionTypeDefinition<string, PaymentProperties> = {
  type: "payment",
  label: "Payment",
  icon: CreditCard,
  color: "#d4f4e4",
  defaultProperties: { amount: 29, currency: "USD", description: "One-time payment" },
  Input: PaymentInput,
  schema,
  formatAnswer: (value) => value,
};
