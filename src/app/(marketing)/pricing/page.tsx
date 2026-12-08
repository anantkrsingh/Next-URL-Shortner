import { Metadata } from "next";
import PricingPlans from "@/components/PricingPlans";

export const metadata: Metadata = {
  title: "Pricing | TinyUR",
  description:
    "TinyUR pricing: a free plan plus Pro and Bulk & API plans with branded domains, analytics, and higher limits — billed in INR through Dodo Payments.",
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
