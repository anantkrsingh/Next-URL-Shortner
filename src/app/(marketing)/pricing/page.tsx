import { Metadata } from "next";
import PricingPlans from "@/components/PricingPlans";

export const metadata: Metadata = {
  title: "Pricing | TinyUR",
  description:
    "Compare TinyUR plans. Create free short links and QR codes, or upgrade for branded domains, editable destinations, and detailed click analytics.",
};

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-white px-4 pt-28 pb-16 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <PricingPlans />
      </div>
    </div>
  );
}
