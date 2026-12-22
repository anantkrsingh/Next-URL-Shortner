import { AccountSection } from "@/components/account/AccountView";

// Explicit so /account/campaigns keeps working next to the campaigns/[campaignId] route.
export default function CampaignsPage() {
  return <AccountSection section="campaigns" />;
}
