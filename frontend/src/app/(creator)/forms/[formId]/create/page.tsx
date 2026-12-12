import { PencilRuler } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";

export default function CreatePage() {
  return (
    <EmptyState
      icon={PencilRuler}
      title="Builder"
      description="Add questions, edit them inline and reorder them by drag and drop, with a live preview."
      className="m-auto"
    />
  );
}
