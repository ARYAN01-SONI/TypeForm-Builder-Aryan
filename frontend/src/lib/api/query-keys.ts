/** The single source of TanStack Query keys, so invalidation can't miss a typo'd key. */
export const queryKeys = {
  forms: ["forms"] as const,
  form: (formId: string) => ["form", formId] as const,
  responses: (formId: string) => ["responses", formId] as const,
  responsesPage: (formId: string, page: number) => ["responses", formId, page] as const,
  summary: (formId: string) => ["summary", formId] as const,
  publicForm: (slug: string) => ["public-form", slug] as const,
};
