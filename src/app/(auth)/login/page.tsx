import { Metadata } from "next";
import Link from "next/link";
import AuthForm from "@/components/AuthForm";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Login | TinyUR",
  description: "Log in to your TinyUR account to manage your short links.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <Card className="w-full max-w-sm gap-6 border-neutral-200 bg-white p-6 text-neutral-900 shadow-sm sm:p-8">
      <CardHeader className="text-center">
        <CardTitle className="text-2xl tracking-tight">Welcome back</CardTitle>
        <CardDescription className="text-neutral-500">Log in to manage your short links.</CardDescription>
      </CardHeader>
      <AuthForm mode="login" initialError={error} />
      <p className="text-center text-sm text-neutral-500">
        Don&apos;t have an account?{" "}
        <Link prefetch={false} href="/signup" className="font-medium text-[#2c5ff6] hover:underline">
          Sign up
        </Link>
      </p>
    </Card>
  );
}
