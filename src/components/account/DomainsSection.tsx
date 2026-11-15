"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { FiCheck, FiCheckCircle, FiClock, FiCopy, FiGlobe, FiLock, FiRefreshCw, FiTrash2 } from "react-icons/fi";
import { useSubscription } from "@/hooks/useSubscription";
import {
  useAddDomain,
  useDomains,
  useRemoveDomain,
  useVerifyDomain,
  type CustomDomain,
} from "@/hooks/useDomains";

export default function DomainsSection() {
  const { data: subscription, isLoading: subLoading } = useSubscription();
  const isPremium =
    !!subscription &&
    subscription.plan !== "free" &&
    subscription.status === "active" &&
    (!subscription.currentPeriodEnd || new Date(subscription.currentPeriodEnd) > new Date());

  const { data: domains = [] } = useDomains(isPremium);
  const addDomain = useAddDomain();
  const [hostname, setHostname] = useState("");

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    if (!hostname.trim()) return;
    try {
      await addDomain.mutateAsync(hostname);
      setHostname("");
    } catch {
      // error shown below via addDomain.error
    }
  }

  const locked = subLoading || !isPremium;

  return (
    <div className="space-y-6">
      <section className="glass-panel rounded-2xl p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-white">Branded domains</h2>
            <p className="mt-1 max-w-lg text-sm text-white/60">
              Use your own domain (e.g. go.yourbrand.com) instead of the shared
              TinyUR domain for every link you create.
            </p>
          </div>
          {!isPremium && !subLoading && (
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/70">
              <FiLock className="h-3 w-3" /> Pro feature
            </span>
          )}
        </div>

        <form onSubmit={handleAdd} className="mt-6 flex max-w-lg flex-col gap-3 sm:flex-row">
          <input
            type="text"
            placeholder="go.yourbrand.com"
            value={hostname}
            onChange={(e) => setHostname(e.target.value)}
            disabled={locked}
            aria-label="Domain"
            className={`w-full glass-input px-4 py-2.5 ${locked ? "opacity-60" : ""}`}
          />
          <button
            type="submit"
            disabled={locked || addDomain.isPending}
            className={`glass-btn shrink-0 px-5 py-2.5 font-semibold ${locked ? "opacity-50" : ""}`}
            title={locked ? "Upgrade to Pro to add a branded domain" : undefined}
          >
            {addDomain.isPending ? "Adding…" : "Add domain"}
          </button>
        </form>

        {addDomain.error && (
          <p className="mt-3 text-sm text-red-300">{addDomain.error.message}</p>
        )}

        {!isPremium && !subLoading && (
          <Link
            href="/account/subscription"
            className="mt-4 inline-block text-sm font-semibold text-blue-300 hover:text-blue-200"
          >
            Upgrade to Pro to unlock branded domains →
          </Link>
        )}
      </section>

      {isPremium && domains.map((d) => <DomainCard key={d.id} domain={d} />)}

      {(!isPremium || domains.length === 0) && (
        <section className="glass-panel rounded-2xl p-6 sm:p-8">
          <h3 className="text-lg font-bold text-white">Preview</h3>
          <p className="mt-1 text-sm text-white/60">
            What a branded link looks like once a domain is connected.
          </p>
          <div className="mt-4 flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3">
            <FiGlobe className="h-5 w-5 shrink-0 text-blue-300" />
            <div className="min-w-0">
              <p className="truncate font-semibold text-white">go.yourbrand.com/launch</p>
              <p className="truncate text-xs text-white/60">
                → https://yourbrand.com/2026/product-launch
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

function DomainCard({ domain }: { domain: CustomDomain }) {
  const verify = useVerifyDomain();
  const remove = useRemoveDomain();

  return (
    <section className="glass-panel rounded-2xl p-6 sm:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="truncate text-lg font-bold text-white">{domain.hostname}</h3>
          <p className="mt-1 text-xs text-white/60">
            {domain.isRoot ? "Root domain" : "Subdomain"}
            {domain.lastCheckedAt && ` · Last checked ${new Date(domain.lastCheckedAt).toLocaleTimeString()}`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {domain.verified ? (
            <>
              <Badge tone="success"><FiCheckCircle className="h-3 w-3" /> Verified</Badge>
              {domain.active && <Badge tone="success"><FiCheck className="h-3 w-3" /> Active</Badge>}
            </>
          ) : (
            <Badge tone="pending"><FiClock className="h-3 w-3" /> Pending verification</Badge>
          )}
        </div>
      </div>

      {!domain.verified && (
        <>
          <p className="mt-5 text-sm text-white/70">
            Add these records at your DNS provider. We check automatically every 30 seconds —
            DNS changes can take a few minutes (sometimes hours) to propagate.
          </p>
          <div className="mt-4 space-y-3">
            {domain.records.map((r) => (
              <div
                key={r.type}
                className="grid gap-2 rounded-xl border border-white/10 bg-white/5 p-4 text-sm sm:grid-cols-[5rem_1fr_1fr_auto] sm:items-center"
              >
                <span className="font-mono font-semibold text-white">{r.type}</span>
                <CopyField label="Name" value={r.name} />
                <CopyField label="Value" value={r.value} />
                {r.verified ? (
                  <Badge tone="success"><FiCheck className="h-3 w-3" /> Verified</Badge>
                ) : (
                  <Badge tone="pending">Not found</Badge>
                )}
              </div>
            ))}
          </div>
        </>
      )}

      {verify.error && <p className="mt-3 text-sm text-red-300">{verify.error.message}</p>}
      {remove.error && <p className="mt-3 text-sm text-red-300">{remove.error.message}</p>}

      <div className="mt-5 flex flex-wrap gap-3">
        {!domain.verified && (
          <button
            type="button"
            onClick={() => verify.mutate(domain.id)}
            disabled={verify.isPending}
            className="glass-btn inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold"
          >
            <FiRefreshCw className={`h-4 w-4 ${verify.isPending ? "animate-spin" : ""}`} />
            {verify.isPending ? "Checking…" : "Verify now"}
          </button>
        )}
        <button
          type="button"
          onClick={() => remove.mutate(domain.id)}
          disabled={remove.isPending}
          className="glass-input inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-red-300 hover:bg-white/10"
        >
          <FiTrash2 className="h-4 w-4" /> {remove.isPending ? "Removing…" : "Remove"}
        </button>
      </div>
    </section>
  );
}

function Badge({ tone, children }: { tone: "success" | "pending"; children: React.ReactNode }) {
  return (
    <span
      className={`inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
        tone === "success" ? "bg-green-500/20 text-green-200" : "bg-amber-500/20 text-amber-200"
      }`}
    >
      {children}
    </span>
  );
}

function CopyField({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard.writeText(value).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        });
      }}
      className="group min-w-0 text-left"
      title={`Copy ${label.toLowerCase()}`}
    >
      <span className="block text-xs text-white/50">{label}</span>
      <span className="flex items-center gap-1.5 font-mono text-white/90">
        <span className="truncate">{value || "—"}</span>
        {copied ? (
          <FiCheck className="h-3.5 w-3.5 shrink-0 text-green-300" />
        ) : (
          <FiCopy className="h-3.5 w-3.5 shrink-0 text-white/40 group-hover:text-white/80" />
        )}
      </span>
    </button>
  );
}
