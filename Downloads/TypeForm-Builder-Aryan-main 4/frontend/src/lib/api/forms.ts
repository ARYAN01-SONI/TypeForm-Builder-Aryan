/** Form queries and the rename mutation, shared by the workspace and the form editor. */
import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { showError } from "@/lib/notify";
import { api } from "./client";
import { queryKeys } from "./query-keys";

export const formsQuery = queryOptions({
  queryKey: queryKeys.forms,
  queryFn: ({ signal }) => api.get("/forms", { signal }),
});

export const formQuery = (formId: string) =>
  queryOptions({
    queryKey: queryKeys.form(formId),
    queryFn: ({ signal }) => api.get("/forms/{form_id}", { path: { form_id: formId }, signal }),
    // While editing, this cache is the live copy (edits are optimistic); a refetch would
    // overwrite edits that are still waiting to be saved.
    staleTime: Infinity,
  });

export function useRenameForm() {
  const queryClient = useQueryClient();
  const setTitle = (formId: string, title: string) => {
    queryClient.setQueryData(formQuery(formId).queryKey, (form) => form && { ...form, title });
    queryClient.setQueryData(formsQuery.queryKey, (forms) =>
      forms?.map((f) => (f.id === formId ? { ...f, title } : f)),
    );
  };

  return useMutation({
    mutationFn: ({ formId, title }: { formId: string; title: string }) =>
      api.patch("/forms/{form_id}", { path: { form_id: formId }, body: { title } }),
    onMutate: async ({ formId, title }) => {
      await queryClient.cancelQueries({ queryKey: formsQuery.queryKey });
      const previous =
        queryClient.getQueryData(formQuery(formId).queryKey)?.title ??
        queryClient.getQueryData(formsQuery.queryKey)?.find((f) => f.id === formId)?.title;
      setTitle(formId, title);
      return { previous };
    },
    onError: (error, { formId }, context) => {
      if (context?.previous) setTitle(formId, context.previous);
      showError(error);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: formsQuery.queryKey }),
  });
}
