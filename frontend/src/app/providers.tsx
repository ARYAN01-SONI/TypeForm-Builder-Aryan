"use client";

import { QueryClient, QueryClientProvider, notifyManager } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { Toaster } from "sonner";
import { SupportChatbot } from "@/components/common/support-chatbot";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ApiError } from "@/lib/api/errors";

// Re-render from cache edits before the next keystroke is handled (the default waits for a
// timer), so e.g. Enter in the options editor focuses the new choice before more typing lands.
notifyManager.setScheduler(queueMicrotask);

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        // Retrying a 4xx won't change the answer.
        retry: (count, error) =>
          !(error instanceof ApiError && error.status >= 400 && error.status < 500) && count < 2,
      },
    },
  });
}

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(makeQueryClient);
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider delayDuration={300}>{children}</TooltipProvider>
      <SupportChatbot />
      <Toaster position="bottom-center" richColors closeButton />
    </QueryClientProvider>
  );
}
