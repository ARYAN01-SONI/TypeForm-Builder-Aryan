import { Workflow } from "lucide-react";
import { ComingSoon } from "@/components/common/coming-soon";

export default function WorkflowPage() {
  return (
    <ComingSoon
      icon={Workflow}
      title="Logic and branching"
      description="Send respondents down different paths depending on their answers."
    />
  );
}
