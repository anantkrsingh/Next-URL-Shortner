"use client";

import { ProgressIndicator } from "@/components/ui/progress-indicator";
import { createContext, useContext, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound, useRouter, useSelectedLayoutSegment } from "next/navigation";
import {
  FiActivity,
  FiBarChart2,
  FiChevronRight,
  FiCode,
  FiCreditCard,
  FiFileText,
  FiGlobe,
  FiHome,
  FiLogOut,
  FiMenu,
  FiPlus,
  FiShield,
  FiSidebar,
  FiUser,
  FiX,
} from "react-icons/fi";
import { useCurrentUser, useLogout } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/useAuthStore";
import ProfileCard from "./ProfileCard";
import ProfileSection from "./ProfileSection";
import SecuritySection from "./SecuritySection";
import UsageSection from "./UsageSection";
import DomainsSection from "./DomainsSection";
import ApiKeySection from "./ApiKeySection";
import SubscriptionSection from "./SubscriptionSection";
import InvoicesSection from "./InvoicesSection";
import AnalyticsSection from "./AnalyticsSection";

export type AccountUser = {
  id: string;
  name: string;
  email: string;
  authProvider: "password" | "google";
  memberSince: string;
};

type SectionId =
  | "profile"
  | "security"
  | "usage"
  | "api"
  | "domains"
  | "analytics"
  | "sms"
  | "subscription"
  | "invoices";

const NAV_GROUPS: {
  label: string;
  items: { id: SectionId; label: string; icon: typeof FiUser }[];
}[] = [
  {
    label: "Account",
    items: [
      { id: "profile", label: "Profile", icon: FiUser },
      { id: "security", label: "Security", icon: FiShield },
      { id: "usage", label: "Account Usage", icon: FiBarChart2 },
      { id: "api", label: "API", icon: FiCode },
      { id: "domains", label: "Branded Domains", icon: FiGlobe },
    ],
  },
  {
    label: "Links",
    items: [
      { id: "analytics", label: "Analytics", icon: FiActivity },
    ],
  },
  {
    label: "Billing",
    items: [
      { id: "subscription", label: "Subscription", icon: FiCreditCard },
      { id: "invoices", label: "Invoices", icon: FiFileText },
    ],
  },
];

// Server-fetched user from the account layout, shared with the section pages.
const AccountUserContext = createContext<AccountUser | null>(null);

// Also read (as a literal) by app/(dashboard)/account/layout.tsx so the first paint matches.
const SIDEBAR_COOKIE = "dashboard_sidebar";

export default function AccountView({
  user: serverUser,
  defaultCollapsed = false,
  children,
}: {
  user: AccountUser;
  defaultCollapsed?: boolean;
  children: React.ReactNode;
}) {
  // Seeds the shared TanStack Query cache + Zustand store with what the
  // server already knew, then keeps them live for the rest of the app.
  useCurrentUser();
  const liveUser = useAuthStore((s) => s.user);
  const displayName = liveUser?.name ?? serverUser.name;
  const router = useRouter();
  const logoutMutation = useLogout();

  const section = useSelectedLayoutSegment();
  const current = NAV_GROUPS.flatMap((g) => g.items).find((i) => i.id === section);

  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const [mobileOpen, setMobileOpen] = useState(false);

  const toggleCollapsed = () => {
    const next = !collapsed;
    setCollapsed(next);
    document.cookie = `${SIDEBAR_COOKIE}=${next ? "collapsed" : "expanded"}; path=/; max-age=31536000; samesite=lax`;
  };

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMobileOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  const logout = async () => {
    await logoutMutation.mutateAsync();
    router.push("/");
    router.refresh();
  };

  // Labels hide only on desktop when collapsed; the mobile drawer always shows them.
  const whenExpanded = cn(
    "transition-[opacity,visibility] duration-200 motion-reduce:transition-none",
    collapsed && "lg:invisible lg:opacity-0"
  );
  const initial = displayName.trim().charAt(0).toUpperCase() || "U";

  return (
    <AccountUserContext.Provider value={{ ...serverUser, name: displayName }}>
      <div className="min-h-svh bg-neutral-50 text-neutral-900">
        {/* Mobile backdrop */}
        <div
          className={cn(
            "fixed inset-0 z-40 bg-neutral-900/30 backdrop-blur-[2px] transition-opacity lg:hidden",
            mobileOpen ? "opacity-100" : "pointer-events-none opacity-0"
          )}
          onClick={() => setMobileOpen(false)}
          aria-hidden
        />

        {/* Sidebar */}
        <aside
          className={cn(
            "fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-neutral-200 bg-white transition-[width,translate] duration-300 ease-in-out motion-reduce:transition-none",
            collapsed ? "lg:w-[72px]" : "lg:w-64",
            mobileOpen ? "translate-x-0 shadow-xl" : "-translate-x-full lg:translate-x-0"
          )}
          aria-label="Dashboard navigation"
        >
          <div className="relative flex h-16 shrink-0 items-center gap-2.5 overflow-hidden px-5">
            <Link prefetch={false} href="/" className={cn("flex shrink-0 items-center gap-2.5 whitespace-nowrap", whenExpanded)} title="TinyUR home">
              <Image src="/icon.png" alt="" width={30} height={30} />
              <span className="text-lg font-bold tracking-tight">TinyUR</span>
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="ml-auto rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 lg:hidden"
              aria-label="Close menu"
            >
              <FiX className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={toggleCollapsed}
              className="absolute right-[18px] hidden rounded-lg bg-white p-2 text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900 lg:inline-flex"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-pressed={collapsed}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              <FiSidebar className="h-[18px] w-[18px]" />
            </button>
          </div>

          <nav className="flex-1 space-y-5 overflow-x-hidden overflow-y-auto px-3 py-3">
            {NAV_GROUPS.map((group) => (
              <div key={group.label}>
                <div className="relative">
                  <p className={cn("whitespace-nowrap px-3 pb-1.5 text-[11px] font-semibold tracking-wider text-neutral-500 uppercase", whenExpanded)}>
                    {group.label}
                  </p>
                  <div
                    aria-hidden="true"
                    className={cn("absolute inset-x-3 top-2 hidden h-px bg-neutral-200 opacity-0 transition-opacity duration-200 motion-reduce:transition-none lg:block", collapsed && "lg:opacity-100")}
                  />
                </div>
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = section === item.id;
                    return (
                      <Link
                        key={item.id}
                        href={`/account/${item.id}`}
                        onClick={() => setMobileOpen(false)}
                        title={collapsed ? item.label : undefined}
                        aria-label={item.label}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                          active
                            ? "bg-[#2c5ff6]/10 text-[#2c5ff6]"
                            : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
                        )}
                      >
                        <Icon className="h-[18px] w-[18px] shrink-0" />
                        <span className={cn("shrink-0 whitespace-nowrap", whenExpanded)}>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          <div className="shrink-0 space-y-1 overflow-hidden border-t border-neutral-200 p-3">
            <Link
              prefetch={false}
              href="/"
              title={collapsed ? "Back to site" : undefined}
              aria-label="Back to site"
              className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
            >
              <FiHome className="h-[18px] w-[18px] shrink-0" />
              <span className={cn("whitespace-nowrap", whenExpanded)}>Back to site</span>
            </Link>
            <div className="relative">
              <div className={cn("w-[231px]", whenExpanded)}>
                <ProfileCard
                  name={displayName}
                  email={serverUser.email}
                  logoutPending={logoutMutation.isPending}
                  onLogout={logout}
                  onAccount={() => setMobileOpen(false)}
                />
              </div>
              <div className={cn(
                "absolute inset-y-0 left-[5px] hidden flex-col items-center justify-center gap-3 transition-[opacity,visibility] duration-200 motion-reduce:transition-none lg:flex",
                collapsed ? "visible opacity-100" : "invisible opacity-0"
              )}>
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2c5ff6] text-sm font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35),inset_0_0_0_1px_rgba(255,255,255,0.08)]"
                  title={`${displayName} · ${serverUser.email}`}
                >
                  {initial}
                </span>
                <button
                  type="button"
                  onClick={logout}
                  disabled={logoutMutation.isPending}
                  className="rounded-lg p-2 text-neutral-500 transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-60"
                  aria-label="Log out"
                  title="Log out"
                >
                  {logoutMutation.isPending ? <ProgressIndicator label="Logging out" /> : <FiLogOut className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </div>
        </aside>

        {/* Main column */}
        <div className={cn("transition-[padding] duration-300 ease-in-out motion-reduce:transition-none", collapsed ? "lg:pl-[72px]" : "lg:pl-64")}>
          <header className="mx-auto flex h-16 w-full max-w-6xl items-center gap-3 px-4 sm:px-6 lg:px-8">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              aria-expanded={mobileOpen}
            >
              <FiMenu className="h-5 w-5" />
            </Button>
            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm">
              <span className="text-neutral-500">Dashboard</span>
              <FiChevronRight className="h-4 w-4 shrink-0 text-neutral-400" aria-hidden />
              <h1 className="truncate font-semibold text-neutral-900">{current?.label ?? "Account"}</h1>
            </nav>
            <Button asChild size="sm" className="ml-auto">
              <Link prefetch={false} href="/">
                <FiPlus className="h-4 w-4" aria-hidden />
                <span className="hidden sm:inline">New link</span>
              </Link>
            </Button>
          </header>

          <main id="main-content" className="mx-auto w-full max-w-6xl px-4 pb-8 sm:px-6 lg:px-8">
            {children}
          </main>
        </div>
      </div>
    </AccountUserContext.Provider>
  );
}

export function AccountSection({ section }: { section: string }) {
  const user = useContext(AccountUserContext)!;
  switch (section) {
    case "profile":
      return <ProfileSection user={user} />;
    case "security":
      return <SecuritySection user={user} />;
    case "usage":
      return <UsageSection />;
    case "api":
      return <ApiKeySection />;
    case "domains":
      return <DomainsSection />;
    case "analytics":
      return <AnalyticsSection />;
  
    case "subscription":
      return <SubscriptionSection />;
    case "invoices":
      return <InvoicesSection />;
    default:
      notFound();
  }
}
