"use client";

import { PendingAction } from "@/components/ui/progress-indicator";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { sharePath } from "@/lib/sharing";
import { useAuthFormReady, useLogin, useSignup } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

type AuthMode = "login" | "signup";

export default function AuthForm({
  mode,
  share = "",
  initialError = "",
}: {
  mode: AuthMode;
  share?: string;
  initialError?: string;
}) {
  const router = useRouter();
  const ready = useAuthFormReady();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(initialError);

  const loginMutation = useLogin();
  const signupMutation = useSignup();
  const mutation = mode === "signup" ? signupMutation : loginMutation;
  const loading = mutation.isPending;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    try {
      if (mode === "signup") {
        await signupMutation.mutateAsync({ name, email, password });
      } else {
        await loginMutation.mutateAsync({ email, password });
      }

      if (share) {
        window.location.replace(sharePath(share));
        return;
      }
      router.push("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    }
  };

  return (
    <form method="post" onSubmit={handleSubmit} className="space-y-4">
      {mode === "signup" && (
        <div className="space-y-2">
          <Label htmlFor="name">
            Name
          </Label>
          <Input
            id="name"
            name="name"
            type="text"
            required
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={!ready || loading}
          />
        </div>
      )}
      <div className="space-y-2">
        <Label htmlFor="email">
          Email
        </Label>
        <Input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={!ready || loading}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">
          Password
        </Label>
        <Input
          id="password"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          disabled={!ready || loading}
        />
      </div>
      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{error}</p>
      )}
      <Button type="submit" disabled={!ready || loading} className="w-full">
        <PendingAction pending={loading} label="Please wait">{mode === "login" ? "Log in" : "Create account"}</PendingAction>
      </Button>

      <div className="flex items-center gap-3 py-1">
        <div className="h-px flex-1 bg-neutral-200" />
        <span className="text-xs text-neutral-400">or</span>
        <div className="h-px flex-1 bg-neutral-200" />
      </div>

      {/* Plain <a>, not next/link: this hits an OAuth-initiating Route
          Handler, not a page. Next's client router probes Link targets with
          a background fetch before falling back to a real navigation, and
          that probe sets its own oauth-state cookie — landing after the
          real navigation's (most likely on a cold first click) overwrites
          the correct cookie and breaks the state check on Google's
          callback. A full browser navigation avoids that race entirely. */}
      <Button asChild variant="outline" className="w-full">
        <a href={share ? "/api/auth/google?share=" + share : "/api/auth/google"}>
          <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
          </svg>
          Continue with Google
        </a>
      </Button>
    </form>
  );
}
