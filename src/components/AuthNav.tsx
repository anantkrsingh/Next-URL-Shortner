"use client";

import ProfileCard from "@/components/account/ProfileCard";
import Link from "next/link";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FiGrid } from "react-icons/fi";
import { useCurrentUser, useLogout } from "@/hooks/useAuth";
import { useAuthStore } from "@/store/useAuthStore";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function AuthNav({
  variant = "desktop",
  onNavigate,
}: {
  variant?: "desktop" | "mobile";
  onNavigate?: () => void;
}) {
  const router = useRouter();
  useCurrentUser(); // fetches /api/auth/me and syncs it into useAuthStore
  const user = useAuthStore((s) => s.user);
  const hydrated = useAuthStore((s) => s.hydrated);
  const logoutMutation = useLogout();

  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const closeMenu = () => setIsOpen(false);

  const logout = async () => {
    try {
      await logoutMutation.mutateAsync();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not log out.");
      return;
    }
    closeMenu();
    onNavigate?.();
    router.push("/");
    router.refresh();
  };

  if (!hydrated) {
    return variant === "desktop" ? <div className="h-10 w-28" /> : null;
  }

  if (user) {
    const initial = user.name.trim().charAt(0).toUpperCase() || "U";

    const navigate = () => {
      closeMenu();
      onNavigate?.();
    };

    return (
      <div
        className="relative"
        onKeyDown={(event) => {
          if (event.key !== "Escape" || !isOpen) return;
          event.stopPropagation();
          closeMenu();
          triggerRef.current?.focus();
        }}
      >
        {variant === "desktop" && (
          <div
            aria-hidden="true"
            onClick={() => {
              closeMenu();
              triggerRef.current?.focus();
            }}
            className={`fixed inset-0 z-10 bg-black/15 backdrop-blur-[2px] transition-[opacity,visibility] duration-200 ease-out motion-reduce:transition-none ${
              isOpen ? "visible opacity-100" : "pointer-events-none invisible opacity-0"
            }`}
          />
        )}
        {variant === "desktop" && (
          <button
            ref={triggerRef}
            type="button"
            onClick={() => setIsOpen((open) => !open)}
            className="relative z-20 flex size-10 items-center justify-center rounded-full bg-[#2c5ff6] text-sm font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] transition-colors hover:bg-[#1f4cdb] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            aria-label="Profile options"
            aria-expanded={isOpen}
          >
            {initial}
          </button>
        )}

        <div
          inert={variant === "desktop" && !isOpen}
          className={variant === "desktop" ? `absolute top-full right-0 z-20 pt-2 transition-[opacity,translate,visibility] duration-200 ease-out motion-reduce:translate-y-0 motion-reduce:transition-none ${
            isOpen ? "visible translate-y-0 opacity-100" : "pointer-events-none invisible -translate-y-1 opacity-0"
          }` : undefined}
        >
          <div className="w-72 max-w-[calc(100vw_-_2rem)] rounded-2xl border border-neutral-200 bg-white p-2 shadow-lg">
            <ProfileCard
              name={user.name}
              email={user.email}
              logoutPending={logoutMutation.isPending}
              onLogout={logout}
              onAccount={navigate}
            />
            <Link
              prefetch={false}
              href="/account"
              onClick={navigate}
              className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-neutral-900 transition-colors hover:bg-neutral-100"
            >
              <FiGrid aria-hidden="true" className="size-4" />
              Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (variant === "mobile") {
    return (
      <>
        <Link prefetch={false}
          href="/login"
          onClick={onNavigate}
          className="text-neutral-900 text-4xl font-semibold hover:text-[#2c5ff6]"
        >
          Log in
        </Link>
        <Button asChild>
          <Link prefetch={false} href="/signup" onClick={onNavigate}>Sign up</Link>
        </Button>
      </>
    );
  }

  return (
    <>
      <Button asChild variant="secondary" size="sm">
        <Link prefetch={false} href="/login">Log in</Link>
      </Button>
      <Button asChild size="sm">
        <Link prefetch={false} href="/signup">Sign up</Link>
      </Button>
    </>
  );
}
