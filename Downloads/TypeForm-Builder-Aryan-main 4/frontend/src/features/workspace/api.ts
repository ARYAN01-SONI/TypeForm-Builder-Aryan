import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { api } from "@/lib/api/client";
import { formQuery, formsQuery } from "@/lib/api/forms";
import { showError } from "@/lib/notify";
import { DEFAULT_THEME } from "@/lib/theme";
import type { FormDetail, FormListItem } from "@/types/api";

const toListItem = (form: FormDetail): FormListItem => ({
  id: form.id,
  title: form.title,
  status: form.status,
  response_count: 0,
  updated_at: form.updated_at,
  public_url: form.public_url,
  accent_color: form.theme.button_color ?? null,
});

/** Creates a blank form and opens it in the builder (with its data already cached). */
export function useCreateForm() {
  const queryClient = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationFn: async () => {
      const form = await api.post("/forms");
      return api.patch("/forms/{form_id}", {
        path: { form_id: form.id },
        body: { theme: DEFAULT_THEME },
      });
    },
    onSuccess: (form) => {
      queryClient.setQueryData(formQuery(form.id).queryKey, form);
      queryClient.setQueryData(
        formsQuery.queryKey,
        (forms) => forms && [toListItem(form), ...forms],
      );
      router.push(`/forms/${form.id}/create`);
    },
    onError: showError,
  });
}

export function useDuplicateForm() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (formId: string) =>
      api.post("/forms/{form_id}/duplicate", { path: { form_id: formId } }),
    onSuccess: (form) => {
      queryClient.setQueryData(formQuery(form.id).queryKey, form);
      queryClient.setQueryData(
        formsQuery.queryKey,
        (forms) => forms && [toListItem(form), ...forms],
      );
      toast.success(`Created “${form.title}”`);
    },
    onError: showError,
  });
}

export function useDeleteForm() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (formId: string) => api.delete("/forms/{form_id}", { path: { form_id: formId } }),
    onMutate: async (formId) => {
      await queryClient.cancelQueries({ queryKey: formsQuery.queryKey });
      const previous = queryClient.getQueryData(formsQuery.queryKey);
      queryClient.setQueryData(formsQuery.queryKey, (forms) =>
        forms?.filter((f) => f.id !== formId),
      );
      return { previous };
    },
    onSuccess: (_, formId) => {
      queryClient.removeQueries({ queryKey: formQuery(formId).queryKey });
      toast.success("Form deleted");
    },
    onError: (error, _, context) => {
      queryClient.setQueryData(formsQuery.queryKey, context?.previous);
      showError(error);
    },
  });
}
