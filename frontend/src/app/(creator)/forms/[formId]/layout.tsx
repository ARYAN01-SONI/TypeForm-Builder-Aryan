import { Suspense, type ReactNode } from "react";
import { FormTopBar } from "@/features/builder/components/form-top-bar";

export default function FormLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-dvh flex-col">
      {/* The bar reads the form ID from the URL, so it streams in after the static shell. */}
      <Suspense fallback={<div className="h-14 shrink-0 border-b border-line bg-panel" />}>
        <FormTopBar />
      </Suspense>
      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto">{children}</main>
    </div>
  );
}
