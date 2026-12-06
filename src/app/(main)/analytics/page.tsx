import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import AnalyticsSection from "@/components/account/AnalyticsSection";

export const metadata: Metadata = {
  title: "Click Analytics | TinyUR",
  description:
    "View detailed click analytics including country, device, OS, browser, and referrer breakdowns.",
};

export default async function AnalyticsPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen px-4 pt-28 pb-16 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <AnalyticsSection />
      </div>
    </div>
  );
}
