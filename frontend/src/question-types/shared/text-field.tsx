import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** The large underlined answer field used by text, email, number and dropdown inputs. */
export const answerFieldClass =
  "w-full border-0 border-b border-answer/30 bg-transparent pb-2 text-2xl leading-snug text-answer outline-none transition-[border-color,box-shadow] placeholder:text-answer/35 focus:border-answer focus:shadow-[0_1px_0_0_var(--form-answer)] read-only:cursor-default sm:text-[30px]";

export function AnswerField({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(answerFieldClass, className)} {...props} />;
}
