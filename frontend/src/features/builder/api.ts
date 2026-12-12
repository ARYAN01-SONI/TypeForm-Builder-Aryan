import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api/client";
import { formQuery, formsQuery } from "@/lib/api/forms";
import { showError } from "@/lib/notify";
import type { QuestionCreate, QuestionOut } from "@/types/api";
import { createAutosave, type QuestionStore } from "./autosave";
import {
  insertAt,
  labelOrDefault,
  moveQuestion,
  orderBy,
  removeQuestion,
  type QuestionEdit,
} from "./questions";
import { useBuilderStore } from "./store";

const saves = createAutosave({
  delay: 600,
  onStatus: (saveStatus) => useBuilderStore.setState({ saveStatus }),
});

/** Set while the tab is closing, so the last saves are sent with `keepalive`. */
let leaving = false;

/** Sends unsaved edits now when the builder unmounts, and warns before closing the tab. */
export function useFlushOnLeave() {
  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!saves.busy) return;
      leaving = true;
      void saves.flush();
      // If the person stays on the page after all, later saves are ordinary requests again.
      setTimeout(() => (leaving = false));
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
  const refreshList = useRefreshFormsList();
  const store: QuestionStore = {
    read: (id) => questions.get().find((q) => q.id === id),
    write: (id, question) => questions.set((qs) => qs.map((q) => (q.id === id ? question : q))),
    save: async (id, body) => {
      const saved = await api.patch("/forms/{form_id}/questions/{question_id}", {
        path: { form_id: formId, question_id: id },
        body,
        keepalive: leaving,
      });
      refreshList();
      return saved;
    },
    onError: showError,
  };
  return (id: string, change: QuestionEdit | ((question: QuestionOut) => QuestionEdit)) =>
    saves.edit(store, id, change);
}

/** The workspace shows "Updated"; mark its list stale after any change to the form. */
function useRefreshFormsList() {
  const queryClient = useQueryClient();
  return () => void queryClient.invalidateQueries({ queryKey: formsQuery.queryKey });
}

/** Creates a question (new or a copy) and selects it. */
export function useAddQuestion(formId: string) {
  const questions = useQuestionsCache(formId);
  const select = useBuilderStore((s) => s.select);
  const refreshList = useRefreshFormsList();
  return useMutation({
    mutationFn: (body: QuestionCreate) =>
      api.post("/forms/{form_id}/questions", { path: { form_id: formId }, body }),
    onSuccess: (question) => {
      questions.set((qs) => insertAt(qs, question, question.position));
      select(question.id);
      refreshList();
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
  options: q.options.length
    ? q.options.map((o, i) => ({ label: labelOrDefault(o.label, i) }))
    : undefined,
  position,
});

export function useDeleteQuestion(formId: string) {
  const questions = useQuestionsCache(formId);
  const refreshList = useRefreshFormsList();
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
    onSuccess: refreshList,
    onError: (error, question, context) => {
      questions.set((qs) => insertAt(qs, question, context?.index ?? qs.length));
      showError(error);
    },
  });
}

/** Moves a question optimistically, then saves the whole order in one request. */
export function useReorderQuestions(formId: string) {
  const questions = useQuestionsCache(formId);
  const refreshList = useRefreshFormsList();
  const { mutate } = useMutation({
    mutationFn: (ids: string[]) =>
      api.put("/forms/{form_id}/questions/order", {
        path: { form_id: formId },
        body: { question_ids: ids },
      }),
    onSuccess: refreshList,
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
