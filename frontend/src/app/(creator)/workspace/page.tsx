import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/common/logo";
import { UserAvatar } from "@/components/common/user-avatar";
import { WorkspaceView } from "@/features/workspace/components/workspace-view";

export const metadata: Metadata = { title: "Workspace" };

export default function WorkspacePage() {
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-line bg-panel px-4 sm:px-6">
        <Link href="/workspace" aria-label="Workspace">
          <Logo />
        </Link>
        <UserAvatar />
      </header>
      <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
        <WorkspaceView />
      </main>
    </div>
  );
}
