import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { FormTabs, FormTabsFallback } from "./form-tabs";

export default function FormLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <div className="sticky top-14 z-30 flex h-12 items-center gap-4 border-b border-line bg-panel px-4 sm:px-6">
        <Link
          href="/workspace"
          className="flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="size-4" />
          <span className="hidden sm:inline">Workspace</span>
        </Link>
        <div className="h-full flex-1 sm:flex sm:justify-center">
          {/* The tabs read the URL, so they stream in after the static shell. */}
          <Suspense fallback={<FormTabsFallback />}>
            <FormTabs />
          </Suspense>
        </div>
        <div className="hidden w-24 sm:block" />
      </div>
      <main className="flex flex-1 flex-col">{children}</main>
    </>
  );
}
