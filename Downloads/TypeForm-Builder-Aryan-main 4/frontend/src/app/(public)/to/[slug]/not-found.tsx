import { FileQuestion } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/common/empty-state";
import { Logo } from "@/components/common/logo";
import { APP_NAME } from "@/lib/constants";

export default function FormNotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-form-bg px-6">
      <div className="flex flex-col items-center">
        <Logo className="mb-8" />
        <EmptyState
          icon={FileQuestion}
          title="This form is not available"
          description="The link may be wrong, or the form is no longer accepting responses."
          action={
            <Link href="/workspace" className="text-sm font-medium text-answer hover:underline">
              Make your own form with {APP_NAME}
            </Link>
          }
        />
      </div>
    </main>
  );
}
