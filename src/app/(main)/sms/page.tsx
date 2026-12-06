import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import SmsLinksSection from "@/components/account/SmsLinksSection";

export const metadata: Metadata = {
  title: "SMS Prefix Links | TinyUR",
  description:
    "Create and manage compact, custom-prefixed short links for SMS campaigns.",
};

export default async function SmsLinksPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen px-4 pt-28 pb-16 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <SmsLinksSection />
      </div>
    </div>
  );
}
