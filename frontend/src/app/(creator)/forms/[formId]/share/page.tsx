import { Share2 } from "lucide-react";
import { EmptyState } from "@/components/common/empty-state";

export default function SharePage() {
  return (
    <EmptyState
      icon={Share2}
      title="Share your form"
      description="Publish the form, then copy its public link to collect responses."
      className="m-auto"
    />
  );
}
