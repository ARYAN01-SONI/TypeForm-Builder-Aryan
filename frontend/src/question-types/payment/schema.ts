import { answer, text } from "../shared/validation";
import type { Question } from "../types";

export interface PaymentProperties {
  amount: number;
  currency: string;
  description: string;
}

export const schema = (q: Question<PaymentProperties>) => answer(q.required, text(500));
