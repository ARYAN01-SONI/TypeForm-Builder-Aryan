import type { Metadata } from "next";
import { Suspense } from "react";
import { LogicEditor } from "@/features/builder/components/logic-editor";

export const metadata: Metadata = { title: "Workflow" };

export default function WorkflowPage() {
  return (
    <Suspense>
      <LogicEditor />
    </Suspense>
  );
}
