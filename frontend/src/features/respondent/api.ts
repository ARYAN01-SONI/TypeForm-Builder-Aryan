import { cache } from "react";
import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import type { AnswerIn } from "@/types/api";

/** The published form, or null for an unknown or draft slug. Cached per request. */
export const getPublicForm = cache(async (slug: string) => {
  try {
    return await api.get("/public/forms/{slug}", { path: { slug } });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
});

export const submitResponse = (slug: string, answers: AnswerIn[], startedAt: string) =>
  api.post("/public/forms/{slug}/responses", {
    path: { slug },
    body: { answers, started_at: startedAt },
  });
