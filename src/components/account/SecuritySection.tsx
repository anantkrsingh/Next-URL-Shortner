"use client";

import { PendingAction } from "@/components/ui/progress-indicator";
import { FormEvent, useRef, useState } from "react";
import { toast, Toaster } from "sonner";
import { useRouter } from "next/navigation";
import { useUpdatePassword } from "@/hooks/useAccount";
import { useLogout } from "@/hooks/useAuth";
import type { AccountUser } from "./AccountView";

export default function SecuritySection({ user }: { user: AccountUser }) {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const isGoogleAccount = user.authProvider === "google";
  const updatePassword = useUpdatePassword();
  const logoutMutation = useLogout();

  const resetForm = () => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (updatePassword.isPending) return;

    const options = { toasterId: "change-password", id: "password-error" };
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error("Fill in all password fields.", options);
      return;
    }
    if (newPassword.length < 8) {
      toast.error("Use at least 8 characters for your new password.", options);
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("New passwords do not match.", options);
      return;
    }

    try {
      await updatePassword.mutateAsync({ currentPassword, newPassword });
      dialogRef.current?.close();
      toast.success("Password updated.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update password.", options);
    }
  };

  const logoutHere = async () => {
    await logoutMutation.mutateAsync();
    router.push("/");
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div className="group relative inline-block">
        <button
          type="button"
          aria-disabled={isGoogleAccount || undefined}
          aria-describedby={isGoogleAccount ? "change-password-tooltip" : undefined}
          onClick={() => {
            if (!isGoogleAccount) dialogRef.current?.showModal();
          }}
          className="light-input px-5 py-2.5 font-semibold text-neutral-900 transition-colors hover:bg-neutral-100 aria-disabled:cursor-not-allowed aria-disabled:opacity-60"
        >
          Change Password
        </button>
        {isGoogleAccount && (
          <span
            id="change-password-tooltip"
            role="tooltip"
            className="invisible absolute top-full left-0 z-10 w-64 pt-2 group-hover:visible group-focus-within:visible"
          >
            <span className="block rounded-lg bg-neutral-900 px-3 py-2 text-sm text-white shadow-md">
              You sign in with Google. Manage your password in your Google account.
            </span>
          </span>
        )}
      </div>

      {!isGoogleAccount && (
        <dialog
          ref={dialogRef}
          aria-labelledby="change-password-title"
          onCancel={(event) => {
            if (updatePassword.isPending) event.preventDefault();
          }}
          onClose={() => {
            resetForm();
            toast.dismiss("password-error");
          }}
          className="m-auto max-h-[calc(100%_-_2rem)] w-[calc(100%_-_2rem)] max-w-md rounded-2xl border border-neutral-200 bg-white p-6 shadow-xl backdrop:bg-black/40"
        >
          <h2 id="change-password-title" className="text-xl font-bold text-neutral-900">
            Change Password
          </h2>
          <form noValidate onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="current-password" className="mb-1 block text-sm font-semibold text-neutral-700">
                Current password
              </label>
              <input
                id="current-password"
                type="password"
                required
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                disabled={updatePassword.isPending}
                className="w-full light-input px-4 py-2.5 disabled:opacity-60"
              />
            </div>
            <div>
              <label htmlFor="new-password" className="mb-1 block text-sm font-semibold text-neutral-700">
                New password
              </label>
              <input
                id="new-password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                disabled={updatePassword.isPending}
                className="w-full light-input px-4 py-2.5 disabled:opacity-60"
              />
            </div>
            <div>
              <label htmlFor="confirm-password" className="mb-1 block text-sm font-semibold text-neutral-700">
                Confirm new password
              </label>
              <input
                id="confirm-password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={updatePassword.isPending}
                className="w-full light-input px-4 py-2.5 disabled:opacity-60"
              />
            </div>

            <div className="flex flex-wrap justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => dialogRef.current?.close()}
                disabled={updatePassword.isPending}
                className="light-input px-4 py-2.5 font-semibold disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={updatePassword.isPending}
                className="glass-btn px-4 py-2.5 font-semibold disabled:opacity-50"
              >
                <PendingAction pending={updatePassword.isPending} label="Updating…">Update password</PendingAction>
              </button>
            </div>
          </form>
          <Toaster id="change-password" richColors />
        </dialog>
      )}

      <section className="border border-neutral-200 bg-white shadow-sm rounded-2xl p-6 sm:p-8">
        <h2 className="text-xl font-bold text-neutral-900">Sessions</h2>
        <p className="mt-1 text-sm text-neutral-500">
          You&apos;re currently signed in on this device.
        </p>
        <button
          type="button"
          onClick={logoutHere}
          disabled={logoutMutation.isPending}
          className="light-input mt-4 px-5 py-2.5 font-semibold text-neutral-900 transition-colors hover:bg-neutral-100 disabled:opacity-60"
        >
          <PendingAction pending={logoutMutation.isPending} label="Logging out…">Log out of this device</PendingAction>
        </button>
      </section>
    </div>
  );
}
