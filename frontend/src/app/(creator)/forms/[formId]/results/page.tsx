import { ChartColumn } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";

export default function ResultsPage() {
  return (
    <EmptyState
      icon={ChartColumn}
      title="Results"
      description="Per-question summaries and every individual response will show up here."
      className="m-auto"
    />
  );
}
