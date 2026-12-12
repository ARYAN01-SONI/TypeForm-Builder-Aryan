import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/common/logo";

export default function CreatorLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-line bg-panel px-4 sm:px-6">
        <Link href="/workspace" aria-label="Workspace">
          <Logo />
        </Link>
        <div
          className="grid size-8 place-items-center rounded-full bg-ink text-xs font-semibold text-white"
          title="Signed in as the default creator"
        >
          AM
        </div>
      </header>
      <div className="flex flex-1 flex-col">{children}</div>
    </div>
  );
}
