import type { Metadata } from "next";
import { Suspense } from "react";
import { ConnectView } from "@/features/connect/components/connect-view";

export const metadata: Metadata = { title: "Connect" };

export default function ConnectPage() {
  return (
    <Suspense>
      <ConnectView />
    </Suspense>
  );
}
