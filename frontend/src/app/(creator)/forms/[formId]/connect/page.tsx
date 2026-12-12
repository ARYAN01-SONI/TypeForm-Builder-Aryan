import { Plug } from "lucide-react";
import { ComingSoon } from "@/components/common/coming-soon";

export default function ConnectPage() {
  return (
    <ComingSoon
      icon={Plug}
      title="Integrations"
      description="Send new responses to Slack, Google Sheets, webhooks and more."
    />
  );
}
