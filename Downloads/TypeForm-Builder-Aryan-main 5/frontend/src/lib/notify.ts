import { toast } from "sonner";
import { ApiError } from "./api/errors";

export function showError(error: unknown) {
  if (error instanceof ApiError) {
    toast.error(error.message, { description: error.details[0]?.message });
  } else {
    toast.error("Something went wrong. Please try again.");
  }
}

export async function copyLink(url: string) {
  try {
    await navigator.clipboard.writeText(url);
    toast.success("Link copied to clipboard");
  } catch {
    toast.error("Couldn't copy the link. Select it and copy it manually.");
  }
}
