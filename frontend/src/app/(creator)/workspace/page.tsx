import { LayoutGrid } from "lucide-react";
import type { Metadata } from "next";
import { EmptyState } from "@/components/common/empty-state";

export const metadata: Metadata = { title: "Workspace" };

export default function WorkspacePage() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-tight">My workspace</h1>
      <section className="mt-6 rounded-xl border border-line bg-panel">
        <EmptyState
          icon={LayoutGrid}
          title="Your forms will appear here"
          description="Create, rename, duplicate and publish forms from this page."
        />
      </section>
    </main>
  );
}
