import type { Metadata } from "next";
import { Suspense } from "react";
import { SharePanel } from "@/features/builder/components/share-panel";

export const metadata: Metadata = { title: "Share" };

export default function SharePage() {
  return (
    <Suspense>
      <SharePanel />
    </Suspense>
  );
}
