import Link from "next/link";
import { FiLogOut, FiUser } from "react-icons/fi";
import { Button } from "@/components/ui/button";
import { ProgressIndicator } from "@/components/ui/progress-indicator";

export default function ProfileCard({
  name,
  email,
  logoutPending,
  onLogout,
  onAccount,
}: {
  name: string;
  email: string;
  logoutPending: boolean;
  onLogout: () => void;
  onAccount: () => void;
}) {
  return (
    <div className="section-card rounded-xl p-4 text-white">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="break-words text-sm font-semibold">{name}</p>
          <p className="mt-1 break-all text-xs text-white/80">{email}</p>
        </div>
        <Button
          variant="secondary"
          size="icon"
          onClick={onLogout}
          disabled={logoutPending}
          aria-label="Log out"
          title="Log out"
          className="size-8"
        >
          {logoutPending ? (
            <ProgressIndicator label="Logging out" />
          ) : (
            <FiLogOut aria-hidden="true" className="size-4" />
          )}
        </Button>
      </div>
      <Button asChild size="sm" className="mt-4">
        <Link prefetch={false} href="/account/profile" onClick={onAccount}>
          <FiUser aria-hidden="true" className="size-4" />
          Account
        </Link>
      </Button>
    </div>
  );
}
