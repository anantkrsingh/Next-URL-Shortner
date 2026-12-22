import { Metadata } from "next";
import Link from "next/link";
import AuthForm from "@/components/AuthForm";
import { shareId } from "@/lib/sharing";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Sign up | TinyUR",
  description: "Create a free TinyUR account to save and manage your short links.",
};

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ share?: string }> }) {
  const share = shareId((await searchParams).share);
  return (
    <Card className="w-full max-w-sm gap-6 border-neutral-200 bg-white p-6 text-neutral-900 shadow-sm sm:p-8">
      <CardHeader className="text-center">
        <CardTitle className="text-2xl tracking-tight">Create an account</CardTitle>
        <CardDescription className="text-neutral-500">{share ? "Use the invited email to view shared analytics." : "Free forever. Save your links and come back anytime."}</CardDescription>
      </CardHeader>
      <AuthForm mode="signup" share={share} />
      <p className="text-center text-sm text-neutral-500">
        Already have an account?{" "}
        <Link prefetch={false} href={share ? "/login?share=" + share : "/login"} className="font-medium text-[#2c5ff6] hover:underline">
          Log in
        </Link>
      </p>
    </Card>
  );
}
