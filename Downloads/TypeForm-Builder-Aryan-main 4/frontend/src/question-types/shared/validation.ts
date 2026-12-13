import { z, type ZodType } from "zod";

// The same messages as the backend handlers, so client and server read identically.
export const messages = {
  required: "Please fill this in.",
  select: "Please make a selection.",
  email: "Hmm, that email doesn't look right.",
  number: "Please enter a number.",
  min: (n: number) => `Please enter a number of at least ${n}.`,
  max: (n: number) => `Please enter a number no greater than ${n}.`,
  maxLength: (n: number) => `Please use at most ${n} characters.`,
  rating: (steps: number) => `Please choose a rating from 1 to ${steps}.`,
  option: "Please choose one of the listed options.",
  oneOption: "Please choose only one option.",
};

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const isEmpty = (value: unknown) =>
  value === undefined ||
  value === null ||
  (typeof value === "string" && value.trim() === "") ||
  (Array.isArray(value) && value.length === 0);

/** Treat empty answers like the server does: an error if required, otherwise skipped. */
export function answer<T>(
  required: boolean,
  schema: ZodType<T>,
  requiredMessage = messages.required,
): ZodType<T | undefined> {
  return z.preprocess(
    (value) => (isEmpty(value) ? undefined : value),
    required
      ? schema.optional().refine((v) => v !== undefined, requiredMessage)
      : schema.optional(),
  ) as ZodType<T | undefined>;
}

export const text = (maxLength: number) =>
  z.string().trim().max(maxLength, messages.maxLength(maxLength));
