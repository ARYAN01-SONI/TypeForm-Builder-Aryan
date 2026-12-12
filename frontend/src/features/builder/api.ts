import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api/client";
import { formQuery, formsQuery } from "@/lib/api/forms";
import { showError } from "@/lib/notify";
import type { QuestionCreate, QuestionOut } from "@/types/api";
import {
  applyEdit,
  insertAt,
  mergeEdits,
  moveQuestion,
  orderBy,
  rememberOptionIds,
  removeQuestion,
  toUpdate,
  type QuestionEdit,
} from "./questions";
import { createSaveQueue } from "./save-queue";
import { useBuilderStore } from "./store";

const saves = createSaveQueue<QuestionEdit>({
  delay: 600,
  merge: mergeEdits,
  onBusyChange: (saving) => useBuilderStore.setState({ saving }),
});

/** Draft option ID → the ID the server gave it. */
const realOptionIds = new Map<string, string>();

/** Sends unsaved edits now when the builder unmounts, and warns before closing the tab. */
export function useFlushOnLeave() {
  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!saves.busy) return;
      void saves.flush();
      event.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      void saves.flush();
    };
  }, []);
}

function useQuestionsCache(formId: string) {
  const queryClient = useQueryClient();
  const key = formQuery(formId).queryKey;
  return {
    get: () => queryClient.getQueryData(key)?.questions ?? [],
    set: (update: (questions: QuestionOut[]) => QuestionOut[]) =>
      queryClient.setQueryData(
        key,
        (form) => form && { ...form, questions: update(form.questions) },
      ),
  };
}

/** Applies an edit at once and autosaves it (debounced, merged per question). */
export function useEditQuestion(formId: string) {
  const questions = useQuestionsCache(formId);

  // On failure, only this question goes back to the server's copy; others keep their edits.
  const restore = async (questionId: string) => {
    saves.discard(questionId);
    const form = await api.get("/forms/{form_id}", { path: { form_id: formId } }).catch(() => null);
    if (!form) return;
    const saved = form.questions.find((q) => q.id === questionId);
    questions.set((qs) =>
      saved ? qs.map((q) => (q.id === questionId ? saved : q)) : removeQuestion(qs, questionId),
    );
  };

  const send = (questionId: string) => async (edit: QuestionEdit) => {
    try {
      const saved = await api.patch("/forms/{form_id}/questions/{question_id}", {
        path: { form_id: formId, question_id: questionId },
        body: toUpdate(edit, realOptionIds),
      });
      rememberOptionIds(edit.options, saved.options, realOptionIds);
    } catch (error) {
      showError(error);
      await restore(questionId);
    }
  };

  // A function edit is computed from the latest cached question, not a possibly stale render.
  return (questionId: string, change: QuestionEdit | ((question: QuestionOut) => QuestionEdit)) => {
    const current = questions.get().find((q) => q.id === questionId);
    if (!current) return;
    const edit = typeof change === "function" ? change(current) : change;
    questions.set((qs) => qs.map((q) => (q.id === questionId ? applyEdit(q, edit) : q)));
    saves.queue(questionId, edit, send(questionId));
  };
}

/** Creates a question (new or a copy) and selects it. */
export function useAddQuestion(formId: string) {
  const questions = useQuestionsCache(formId);
  const select = useBuilderStore((s) => s.select);
  return useMutation({
    mutationFn: (body: QuestionCreate) =>
      api.post("/forms/{form_id}/questions", { path: { form_id: formId }, body }),
    onSuccess: (question) => {
      questions.set((qs) => insertAt(qs, question, question.position));
      select(question.id);
    },
    onError: showError,
  });
}

export const copyOf = (q: QuestionOut, position: number): QuestionCreate => ({
  type: q.type,
  title: q.title,
  description: q.description,
  required: q.required,
  properties: q.properties,
  options: q.options.length ? q.options.map((o) => ({ label: o.label })) : undefined,
  position,
});

export function useDeleteQuestion(formId: string) {
  const questions = useQuestionsCache(formId);
  return useMutation({
    mutationFn: (question: QuestionOut) => {
      saves.discard(question.id);
      return api.delete("/forms/{form_id}/questions/{question_id}", {
        path: { form_id: formId, question_id: question.id },
      });
    },
    onMutate: (question) => {
      const index = questions.get().findIndex((q) => q.id === question.id);
      questions.set((qs) => removeQuestion(qs, question.id));
      return { index };
    },
    onError: (error, question, context) => {
      questions.set((qs) => insertAt(qs, question, context?.index ?? qs.length));
      showError(error);
    },
  });
}

/** Moves a question optimistically, then saves the whole order in one request. */
export function useReorderQuestions(formId: string) {
  const questions = useQuestionsCache(formId);
  const { mutate } = useMutation({
    mutationFn: (ids: string[]) =>
      api.put("/forms/{form_id}/questions/order", {
        path: { form_id: formId },
        body: { question_ids: ids },
      }),
  });

  return (activeId: string, overId: string) => {
    const before = questions.get().map((q) => q.id);
    const moved = moveQuestion(questions.get(), activeId, overId);
    if (!moved) return;
    questions.set(() => moved);
    mutate(
      moved.map((q) => q.id),
      {
        onError: (error) => {
          questions.set((qs) => orderBy(qs, before));
          showError(error);
        },
      },
    );
  };
}

/** Publish (after saving pending edits) or unpublish. */
export function usePublishForm(formId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (publish: boolean) => {
      const path = { form_id: formId };
      if (!publish) return api.post("/forms/{form_id}/unpublish", { path });
      await saves.flush();
      return api.post("/forms/{form_id}/publish", { path });
    },
    onSuccess: ({ status, public_url }) => {
      queryClient.setQueryData(
        formQuery(formId).queryKey,
        (form) => form && { ...form, status, public_url },
      );
      void queryClient.invalidateQueries({ queryKey: formsQuery.queryKey });
      if (status === "draft") toast.success("Unpublished. The link no longer accepts responses.");
    },
    onError: showError,
  });
}
