"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { useAuthFormReady } from "@/hooks/useAuth";

export function SwitchAccount({ id }: { id?: string }) {
  const ready = useAuthFormReady();
  const [error, setError] = useState(false);
  return (
    <>
      <Button
        size="sm"
        variant="outline"
        disabled={!ready}
        onClick={async () => {
          try {
            await apiFetch("/api/auth/logout", { method: "POST" });
            window.location.replace(id ? "/login?share=" + id : "/login");
          } catch {
            setError(true);
          }
        }}
      >
        Switch account
      </Button>
      {error && <p role="alert">Could not sign out. Try again.</p>}
    </>
  );
}

export default function VerifyShare({ email, id }: { email: string; id?: string }) {
  const ready = useAuthFormReady();
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function verify(code?: string) {
    setBusy(true);
    setError("");
    try {
      await apiFetch("/api/auth/verify-share", {
        method: "POST",
        body: JSON.stringify(code ? { code } : { action: "send" }),
      });
      if (code) window.location.reload();
      else setSent(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-4 text-sm">
      <h2 className="text-xl font-bold">Verify your email</h2>
      <p className="break-words [overflow-wrap:anywhere]">
        {sent
          ? "Enter the eight-digit code sent to "
          : "To view shared analytics, confirm you have access to "}
        <strong>{email}</strong>.
      </p>
      {sent && (
        <form
          method="post"
          className="flex flex-wrap gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            void verify(String(new FormData(event.currentTarget).get("code")));
          }}
        >
          <input
            name="code"
            aria-label="Verification code"
            autoComplete="one-time-code"
            inputMode="numeric"
            pattern="[0-9]{8}"
            maxLength={8}
            required
            className="w-40 rounded-lg border border-neutral-300 px-3 py-2"
          />
          <Button type="submit" size="sm" disabled={busy}>
            Verify email
          </Button>
        </form>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant={sent ? "ghost" : "default"}
          disabled={!ready || busy}
          onClick={() => verify()}
        >
          {busy ? "Please wait…" : sent ? "Send another code" : "Send verification code"}
        </Button>
        {id && <SwitchAccount id={id} />}
      </div>
      {error && (
        <p role="alert" className="text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
