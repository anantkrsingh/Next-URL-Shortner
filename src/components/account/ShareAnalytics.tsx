"use client";

import { useId, useState, type FormEvent } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton, SkeletonGroup } from "@/components/ui/skeleton";
import { Field, InfoTip, inputClass } from "@/components/ui/field";
import { apiFetch } from "@/lib/api";
import { metrics, metricNames, sharePath, type Metric } from "@/lib/sharing";

type Share = {
  id: string;
  email: string;
  metrics: Metric[];
  expiresAt: string | null;
  expired: boolean;
};

type Action = { method: "POST" | "PATCH" | "DELETE"; at: string; body: object };

const compact = "px-3 py-1";

function formatExpiry(iso: string) {
  return (
    new Date(iso).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "UTC",
    }) + " UTC"
  );
}

async function copyInvite(share: Share) {
  if (share.expiresAt && Date.parse(share.expiresAt) <= Date.now()) {
    toast.error("This invitation has expired.");
    return;
  }
  const url = new URL(sharePath(share.id), process.env.NEXT_PUBLIC_APP_URL || window.location.origin);
  try {
    await navigator.clipboard.writeText(url.href);
    toast.success("Invite link copied");
  } catch {
    window.prompt("Copy this invite link", url.href);
  }
}

function readForm(form: HTMLFormElement) {
  const data = new FormData(form);
  return { email: data.get("email"), metrics: data.getAll("metrics") };
}

function MetricPicker({ available, isChecked }: { available: Metric[]; isChecked: (m: Metric) => boolean }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 flex items-center gap-1 text-xs font-medium text-neutral-600">
        Visible metrics
        <InfoTip label="Visible metrics">
          Only the ticked numbers appear on the partner’s page. Registrations and enquiries need connected
          conversion tracking.
        </InfoTip>
      </legend>
      <div className="flex flex-wrap gap-1.5">
        {metrics.map((m) => {
          const off = !available.includes(m);
          return (
            <label
              key={m}
              title={off ? "Requires connected tracking" : undefined}
              className="inline-flex cursor-pointer select-none items-center gap-1.5 rounded-full border border-neutral-300 bg-white px-2.5 py-1 text-sm transition-colors has-checked:border-[#2c5ff6] has-checked:bg-blue-50 has-checked:text-[#1f4cdb] has-focus-visible:ring-2 has-focus-visible:ring-blue-500 has-disabled:cursor-not-allowed has-disabled:border-dashed has-disabled:bg-transparent has-disabled:text-neutral-400"
            >
              <input
                type="checkbox"
                name="metrics"
                value={m}
                disabled={off}
                defaultChecked={!off && isChecked(m)}
                className="size-3.5 accent-[#2c5ff6]"
              />
              {metricNames[m]}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function ShareSkeleton() {
  return (
    <SkeletonGroup label="Loading partner permissions" className="w-full min-w-0 space-y-3 rounded-xl bg-neutral-50 p-3 sm:p-4">
      <Skeleton className="h-5 w-36" />
      <div className="space-y-1.5 sm:max-w-md">
        <Skeleton className="h-3.5 w-24" />
        <Skeleton className="h-9 w-full rounded-lg" />
      </div>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {[24, 32, 20, 20, 24, 40, 36].map((w, i) => (
            <Skeleton key={i} className="h-7 rounded-full" style={{ width: w * 4 }} />
          ))}
        </div>
        <Skeleton className="h-9 w-36 rounded-full" />
      </div>
      <div className="divide-y divide-neutral-200 rounded-lg border border-neutral-200 bg-white">
        {[0, 1].map((i) => (
          <div key={i} className="flex flex-wrap items-center gap-3 px-3 py-2.5">
            <div className="min-w-0 flex-1 space-y-1.5">
              <Skeleton className="h-4 w-56 max-w-full" />
              <Skeleton className="h-3 w-72 max-w-full" />
            </div>
            <Skeleton className="h-7 w-48 rounded-full" />
          </div>
        ))}
      </div>
    </SkeletonGroup>
  );
}

function ErrorText({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="text-sm text-red-700">
      {message}
    </p>
  );
}

export default function ShareAnalytics({ userId, linkId }: { userId: string; linkId: string }) {
  const endpoint = "/api/campaigns/links/" + linkId + "/shares";
  const emailId = useId();
  const [editing, setEditing] = useState("");
  const [inviteKey, setInviteKey] = useState(0);
  const [problem, setProblem] = useState<{ at: string; message: string } | null>(null);
  const query = useQuery({
    queryKey: ["link-shares", userId, linkId],
    queryFn: () =>
      apiFetch<{ available: Metric[]; shares: Share[]; localDelivery: boolean }>(endpoint, {
        cache: "no-store",
      }),
    gcTime: 0,
    retry: false,
  });
  const mutation = useMutation({
    mutationFn: ({ method, body }: Action) => apiFetch(endpoint, { method, body: JSON.stringify(body) }),
    onMutate: () => setProblem(null),
    onError: (error, { at }) => setProblem({ at, message: error.message }),
    onSuccess: async (_, { method, at }) => {
      await query.refetch();
      if (method === "POST") setInviteKey((k) => k + 1);
      // Only close the editor that this action affected.
      setEditing((current) => (method === "PATCH" || current === at ? "" : current));
      toast.success(
        method === "POST"
          ? query.data?.localDelivery
            ? "Invitation saved to local outbox"
            : "Invitation sent"
          : method === "DELETE"
            ? "Access revoked"
            : "Permissions saved",
      );
    },
  });

  if (query.isPending) return <ShareSkeleton />;
  if (query.error)
    return (
      <p role="alert" className="flex w-full items-center gap-2 text-sm">
        {query.error.message}
        <Button variant="outline" size="sm" className={compact} onClick={() => query.refetch()}>
          Retry
        </Button>
      </p>
    );

  const { shares, available } = query.data;
  const busy = mutation.isPending;
  const errorAt = (at: string) => (problem?.at === at ? problem.message : undefined);

  function edit(id: string) {
    setProblem(null);
    setEditing(id);
  }

  function submit(event: FormEvent<HTMLFormElement>, share?: Share) {
    event.preventDefault();
    const at = share?.id ?? "new";
    const values = readForm(event.currentTarget);
    if (!values.metrics.length) {
      setProblem({ at, message: "Choose at least one metric." });
      return;
    }
    mutation.mutate(
      share
        ? {
            method: "PATCH",
            at,
            // Keep a still-valid expiry; an expired grant is renewed without one.
            body: { id: at, metrics: values.metrics, expiresAt: share.expired ? null : share.expiresAt },
          }
        : { method: "POST", at, body: values },
    );
  }

  return (
    <section className="w-full min-w-0 space-y-3 rounded-xl bg-neutral-50 p-3 sm:p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
        <h3 className="font-semibold">Invite a partner</h3>
        <p className="text-xs text-neutral-500">
          Partners see aggregates for this link only. Breakdowns can reveal the total when added together.
          {available.length < metrics.length && " Dashed metrics need connected tracking."}
        </p>
      </div>

      <form key={inviteKey} className="space-y-3" onSubmit={(e) => submit(e)}>
        <Field
          label="Partner email"
          htmlFor={emailId}
          required
          className="sm:max-w-md"
          info="We email an invitation to this address. When they sign in with it, they see the metrics you tick below, for this link only."
        >
          <input
            id={emailId}
            type="email"
            name="email"
            required
            aria-required="true"
            maxLength={254}
            placeholder="partner@company.com"
            className={inputClass}
          />
        </Field>
        <div className="flex flex-wrap items-end justify-between gap-2">
          <MetricPicker available={available} isChecked={(m) => m === "clicks"} />
          <Button size="sm" type="submit" disabled={busy}>
            {busy && mutation.variables?.method === "POST" ? "Sending…" : "Send invitation"}
          </Button>
        </div>
        <ErrorText message={errorAt("new")} />
      </form>

      {shares.length > 0 && (
        <div>
          <h4 className="mb-1 text-xs font-medium text-neutral-500">Partners with access ({shares.length})</h4>
          <ul className="divide-y divide-neutral-200 rounded-lg border border-neutral-200 bg-white">
            {shares.map((share) => {
              const { expired } = share;
              const isEditing = editing === share.id;
              return (
                <li key={share.id} className="px-3 py-2">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold" title={share.email}>
                        {share.email}
                      </p>
                      <p className="text-xs text-neutral-600">
                        {share.metrics
                          .map((m) => metricNames[m] + (available.includes(m) ? "" : " (tracking off)"))
                          .join(", ")}
                        <span className="mx-1.5 text-neutral-300">·</span>
                        {share.expiresAt ? (
                          <span className={expired ? "font-medium text-red-700" : undefined}>
                            {(expired ? "Expired " : "Expires ") + formatExpiry(share.expiresAt)}
                          </span>
                        ) : (
                          "No expiration"
                        )}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1">
                      {!expired && (
                        <>
                          <Button
                            size="sm"
                            variant="ghost"
                            className={compact}
                            disabled={busy}
                            onClick={() => copyInvite(share)}
                          >
                            Copy invite
                          </Button>
                          <Button asChild size="sm" variant="ghost" className={compact}>
                            <a href={sharePath(share.id) + "?preview=1"} target="_blank" rel="noreferrer">
                              Preview
                            </a>
                          </Button>
                        </>
                      )}
                      <Button
                        size="sm"
                        variant={isEditing ? "outline" : "ghost"}
                        className={compact}
                        aria-expanded={isEditing}
                        disabled={busy}
                        onClick={() => edit(isEditing ? "" : share.id)}
                      >
                        {expired ? "Renew access" : "Edit access"}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className={compact + " text-red-700 hover:bg-red-50 hover:text-red-800"}
                        disabled={busy}
                        onClick={() => {
                          if (window.confirm("Revoke access for " + share.email + "?"))
                            mutation.mutate({ method: "DELETE", at: share.id, body: { id: share.id } });
                        }}
                      >
                        Revoke
                      </Button>
                    </div>
                  </div>

                  {isEditing && (
                    <form
                      className="mt-2 space-y-2 border-t border-neutral-100 pt-2"
                      onSubmit={(e) => submit(e, share)}
                    >
                      <MetricPicker available={available} isChecked={(m) => share.metrics.includes(m)} />
                      <div className="flex flex-wrap items-center gap-2">
                        <Button size="sm" type="submit" disabled={busy}>
                          {busy && mutation.variables?.at === share.id ? "Saving…" : "Save permissions"}
                        </Button>
                        <Button size="sm" variant="ghost" disabled={busy} onClick={() => edit("")}>
                          Cancel
                        </Button>
                      </div>
                      {expired && (
                        <p className="text-xs text-neutral-500">
                          Saving renews access until you revoke it.
                        </p>
                      )}
                    </form>
                  )}
                  <ErrorText message={errorAt(share.id)} />
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
