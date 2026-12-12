import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api/client";
import { formQuery, formsQuery } from "@/lib/api/forms";
import { showError } from "@/lib/notify";
import type { LogicRule, QuestionCreate, QuestionOut } from "@/types/api";
import { createAutosave, type QuestionStore, type SaveStatus } from "./autosave";
import { createFormAutosave, type FormEdit, type FormStore } from "./form-autosave";
import {
  insertAt,
  labelOrDefault,
  moveQuestion,
  orderBy,
  removeQuestion,
  type QuestionEdit,
} from "./questions";
import { createSaveQueue } from "./save-queue";
import { useBuilderStore } from "./store";

const SAVE_DELAY = 600;

/** The top bar's status covers every queue: questions, form (theme/settings) and logic edits. */
const statuses: Record<"questions" | "form" | "logic", SaveStatus> = {
  questions: "saved",
  form: "saved",
  logic: "saved",
};
const report = (source: keyof typeof statuses) => (status: SaveStatus) => {
  statuses[source] = status;
  const all = Object.values(statuses);
  useBuilderStore.setState({
    saveStatus: all.includes("saving") ? "saving" : all.includes("failed") ? "failed" : "saved",
  });
};

const saves = createAutosave({ delay: SAVE_DELAY, onStatus: report("questions") });

const formSaves = createFormAutosave({ delay: SAVE_DELAY, onStatus: report("form") });

const flushAll = () => Promise.all([saves.flush(), formSaves.flush(), logicSaves.flush()]);

/** The Workflow tab's rules: saved whole, debounced, like question edits (only the latest counts). */
const logicSaves = createSaveQueue<LogicRule[]>({
  delay: SAVE_DELAY,
  merge: (_, latest) => latest,
  // Runs after each save settles, so it sees that save's result.
  onBusyChange: () => reportLogic(),
});
/** Forms whose last logic save failed; a later successful save clears it. */
const logicFailed = new Set<string>();
const reportLogic = () =>
  report("logic")(logicSaves.busy ? "saving" : logicFailed.size ? "failed" : "saved");

/** The last rule set the server has, per form, to roll back to if a save fails. */
const savedLogic = new Map<string, LogicRule[]>();

/** Set while the tab is closing, so the last saves are sent with `keepalive`. */
let leaving = false;

/** Sends unsaved edits now when the builder unmounts, and warns before closing the tab. */
export function useFlushOnLeave() {
  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!saves.busy && !formSaves.busy && !logicSaves.busy) return;
      leaving = true;
      void flushAll();
      // If the person stays on the page after all, later saves are ordinary requests again.
      setTimeout(() => (leaving = false));
      event.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      void flushAll();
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
  const queryClient = useQueryClient();
  const questions = useQuestionsCache(formId);
  const refreshList = useRefreshFormsList();
  const syncLogic = useSyncLogic(formId);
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
      // Only a removed choice can break a rule; reload the rules only if one used it.
      const kept = new Set(saved.options.map((o) => o.id));
      const logic = queryClient.getQueryData(formQuery(formId).queryKey)?.logic ?? [];
      if (
        logic.some(
          (r) =>
            r.question_id === id &&
            r.op !== "always" &&
            typeof r.value === "string" &&
            !kept.has(r.value),
        )
      ) {
        syncLogic("A rule can't use a choice that was removed.");
      }
      return saved;
    },
    onError: showError,
  };
  return (id: string, change: QuestionEdit | ((question: QuestionOut) => QuestionEdit)) =>
    saves.edit(store, id, change);
}

/**
 * Applies a theme or settings edit at once and autosaves it (debounced, merged). If the save
 * fails, both go back to the last saved copy.
 */
export function useEditForm(formId: string) {
  const queryClient = useQueryClient();
  const key = formQuery(formId).queryKey;
  const refreshList = useRefreshFormsList();
  const store: FormStore = {
    read: () => {
      const form = queryClient.getQueryData(key);
      return form && { theme: form.theme, settings: form.settings };
    },
    write: (_, look) => queryClient.setQueryData(key, (form) => form && { ...form, ...look }),
    save: async (id, body) => {
      const saved = await api.patch("/forms/{form_id}", {
        path: { form_id: id },
        body,
        keepalive: leaving,
      });
      refreshList();
      return saved;
    },
    onError: showError,
  };
  return (edit: FormEdit) => formSaves.edit(store, formId, edit);
}

/** Applies a new rule set at once and autosaves it; a failed save restores the last saved set. */
export function useEditLogic(formId: string) {
  const queryClient = useQueryClient();
  const key = formQuery(formId).queryKey;
  const setLogic = (logic: LogicRule[]) =>
    queryClient.setQueryData(key, (form) => form && { ...form, logic });
  return (logic: LogicRule[]) => {
    const current = queryClient.getQueryData(key)?.logic;
    if (!current) return;
    if (!savedLogic.has(formId)) savedLogic.set(formId, current);
    setLogic(logic);
    logicSaves.queue(formId, logic, async (rules) => {
      try {
        await api.put("/forms/{form_id}/logic", {
          path: { form_id: formId },
          body: {
            rules: rules.map(({ question_id, op, value, target_question_id }) => ({
              question_id,
              op,
              value,
              target_question_id,
            })),
          },
          keepalive: leaving,
        });
        savedLogic.set(formId, rules);
        logicFailed.delete(formId);
      } catch (error) {
        logicSaves.discard(formId);
        setLogic(savedLogic.get(formId) ?? []);
        logicFailed.add(formId);
        showError(error);
      }
    });
  };
}

/**
 * Reorders and deletes also delete the logic rules they break (on the server, in the same
 * transaction). Reloads the rules when the form has any, and says why some went away.
 */
function useSyncLogic(formId: string) {
  const queryClient = useQueryClient();
  const key = formQuery(formId).queryKey;
  return (reason: string) => {
    const before = queryClient.getQueryData(key)?.logic.length;
    if (!before) return;
    api
      .get("/forms/{form_id}/logic", { path: { form_id: formId } })
      .then((logic) => {
        savedLogic.set(formId, logic);
        queryClient.setQueryData(key, (form) => form && { ...form, logic });
        const removed = before - logic.length;
        if (removed > 0) {
          const count = removed === 1 ? "1 logic rule was" : `${removed} logic rules were`;
          toast.info(`${count} removed`, { description: reason });
        }
      })
      .catch(showError);
  };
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
  const syncLogic = useSyncLogic(formId);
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
    onSuccess: () => {
      refreshList();
      syncLogic("A rule can't jump from or to a deleted question.");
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
  const refreshList = useRefreshFormsList();
  const syncLogic = useSyncLogic(formId);
  const { mutate } = useMutation({
    mutationFn: (ids: string[]) =>
      api.put("/forms/{form_id}/questions/order", {
        path: { form_id: formId },
        body: { question_ids: ids },
      }),
    onSuccess: () => {
      refreshList();
      syncLogic("Logic can only jump forward, to a later question.");
    },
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
      await flushAll();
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
