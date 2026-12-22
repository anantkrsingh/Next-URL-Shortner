import { AccountCampaign } from "@/components/account/AccountView";

export default async function CampaignPage({ params }: { params: Promise<{ campaignId: string }> }) {
  const { campaignId } = await params;
  return <AccountCampaign campaignId={campaignId} />;
}
