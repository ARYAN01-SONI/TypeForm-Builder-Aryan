import type { Metadata } from "next";
import { Suspense } from "react";
import { ResultsView } from "@/features/results/components/results-view";

export const metadata: Metadata = { title: "Results" };

export default function ResultsPage() {
  return (
    <Suspense>
      <ResultsView />
    </Suspense>
  );
}
