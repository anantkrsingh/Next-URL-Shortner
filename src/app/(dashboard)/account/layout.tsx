import { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import AccountView from "@/components/account/AccountView";

export const metadata: Metadata = {
  title: "Your Account | TinyUR",
  description:
    "Manage your TinyUR profile, security, account usage, branded domains, subscription, and invoices.",
};

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const sessionUser = await getCurrentUser();
  if (!sessionUser) {
    redirect("/login");
  }

  const user = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    select: {
      id: true,
      name: true,
      email: true,
      googleId: true,
      createdAt: true,
    },
  });

  if (!user) {
    redirect("/login");
  }

  const sidebarCollapsed = (await cookies()).get("dashboard_sidebar")?.value === "collapsed";

  return (
    <AccountView
      defaultCollapsed={sidebarCollapsed}
      user={{
        id: user.id,
        name: user.name,
        email: user.email,
        authProvider: user.googleId ? "google" : "password",
        memberSince: user.createdAt.toISOString(),
      }}
    >
      {children}
    </AccountView>
  );
}
