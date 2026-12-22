import { Metadata } from "next";
import Link from "next/link";
import AuthForm from "@/components/AuthForm";
import { shareId } from "@/lib/sharing";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Login | TinyUR",
  description: "Log in to your TinyUR account to manage your short links.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; share?: string }>;
}) {
  const { error, share: raw } = await searchParams;
  const share = shareId(raw);

  return (
    <Card className="w-full max-w-sm gap-6 border-neutral-200 bg-white p-6 text-neutral-900 shadow-sm sm:p-8">
      <CardHeader className="text-center">
        <CardTitle className="text-2xl tracking-tight">Welcome back</CardTitle>
        <CardDescription className="text-neutral-500">{share ? "Sign in with the invited email to view shared analytics." : "Log in to manage your short links."}</CardDescription>
      </CardHeader>
      <AuthForm mode="login" initialError={error} share={share} />
      <p className="text-center text-sm text-neutral-500">
        Don&apos;t have an account?{" "}
        <Link prefetch={false} href={share ? "/signup?share=" + share : "/signup"} className="font-medium text-[#2c5ff6] hover:underline">
          Sign up
        </Link>
      </p>
    </Card>
  );
}
