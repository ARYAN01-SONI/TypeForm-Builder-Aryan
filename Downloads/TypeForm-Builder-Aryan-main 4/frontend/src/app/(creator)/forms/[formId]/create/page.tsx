import type { Metadata } from "next";
import { Suspense } from "react";
import { Builder, BuilderSkeleton } from "@/features/builder/components/builder";

export const metadata: Metadata = { title: "Create" };

export default function CreatePage() {
  return (
    <Suspense fallback={<BuilderSkeleton />}>
      <Builder />
    </Suspense>
  );
}
