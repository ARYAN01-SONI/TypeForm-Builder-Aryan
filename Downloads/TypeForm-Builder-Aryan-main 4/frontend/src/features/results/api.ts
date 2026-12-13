import { keepPreviousData, queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api/client";
import { formsQuery } from "@/lib/api/forms";
import { queryKeys } from "@/lib/api/query-keys";
import { showError } from "@/lib/notify";
import type { ResponsePage } from "@/types/api";

export const PAGE_SIZE = 20;

export const summaryQuery = (formId: string) =>
  queryOptions({
    queryKey: queryKeys.summary(formId),
    queryFn: ({ signal }) =>
      api.get("/forms/{form_id}/summary", { path: { form_id: formId }, signal }),
  });

export const responsesQuery = (formId: string, page: number) =>
  queryOptions({
    queryKey: queryKeys.responsesPage(formId, page),
    queryFn: ({ signal }) =>
      api.get("/forms/{form_id}/responses", {
        path: { form_id: formId },
        query: { page, page_size: PAGE_SIZE },
        signal,
      }),
    placeholderData: keepPreviousData,
  });

/** Removes the response from the table and the counts at once, then refetches what it affects. */
export function useDeleteResponse(formId: string) {
  const queryClient = useQueryClient();
  const summaryKey = summaryQuery(formId).queryKey;
  const pagesKey = queryKeys.responses(formId);

  return useMutation({
    mutationFn: (responseId: string) =>
      api.delete("/forms/{form_id}/responses/{response_id}", {
        path: { form_id: formId, response_id: responseId },
      }),
    onMutate: async (responseId) => {
      await queryClient.cancelQueries({ queryKey: pagesKey });
      await queryClient.cancelQueries({ queryKey: summaryKey });
      const pages = queryClient.getQueriesData<ResponsePage>({ queryKey: pagesKey });
      const summary = queryClient.getQueryData(summaryKey);
      queryClient.setQueriesData<ResponsePage>(
        { queryKey: pagesKey },
        (page) =>
          page && {
            ...page,
            items: page.items.filter((r) => r.id !== responseId),
            total: page.total - 1,
          },
      );
      queryClient.setQueryData(
        summaryKey,
        (s) => s && { ...s, total_responses: s.total_responses - 1 },
      );
      return { pages, summary };
    },
    onSuccess: () => toast.success("Response deleted"),
    onError: (error, _, context) => {
      context?.pages.forEach(([key, page]) => queryClient.setQueryData(key, page));
      queryClient.setQueryData(summaryKey, context?.summary);
      showError(error);
    },
    onSettled: () =>
      Promise.all(
        [pagesKey, summaryKey, formsQuery.queryKey].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      ),
  });
}
