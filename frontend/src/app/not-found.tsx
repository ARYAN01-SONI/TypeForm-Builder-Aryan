import Link from "next/link";
import { FileQuestion } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";
import { Logo } from "@/components/common/logo";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-panel">
      <div className="flex flex-col items-center">
        <Logo className="mb-8" />
        <EmptyState
          icon={FileQuestion}
          title="This page doesn't exist"
          description="The link may be broken, or the form may no longer be accepting responses."
          action={
            <Link href="/workspace" className="text-sm font-medium text-answer hover:underline">
              Go to your workspace
            </Link>
          }
        />
      </div>
    </main>
  );
}
