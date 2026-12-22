"use client";

import { PendingAction, ProgressIndicator } from "@/components/ui/progress-indicator";
import { LoadingStatus, Skeleton } from "@/components/ui/skeleton";
import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { FiCheck, FiCheckCircle, FiClock, FiCopy, FiEye, FiEyeOff, FiPlus, FiRefreshCw, FiTrash2 } from "react-icons/fi";
import { toast, Toaster } from "sonner";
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

  const { data: domains = [], isLoading: domainsLoading, isError } = useDomains(isPremium);
  const addDomain = useAddDomain();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [hostname, setHostname] = useState("");

  async function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isPremium || addDomain.isPending) return;

    const options = { toasterId: "add-domain", id: "add-domain-error" };
    if (!hostname.trim()) {
      toast.error("Enter a domain.", options);
      return;
    }

    try {
      await addDomain.mutateAsync(hostname.trim());
      dialogRef.current?.close();
      toast.success("Domain added.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not add domain.", options);
    }
  }

  return (
    <section className="rounded-2xl border border-neutral-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 p-6 sm:px-8">
        <h2 className="text-xl font-bold text-neutral-900">Your domains</h2>
        <button
          type="button"
          disabled={!isPremium}
          onClick={() => dialogRef.current?.showModal()}
          className="glass-btn ml-auto inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold disabled:opacity-50"
        >
          <FiPlus aria-hidden="true" className="h-4 w-4" />
          Add domain
        </button>
      </div>
      <div className="overflow-x-auto">
        <table aria-label="Your domains" className="w-full min-w-[42rem] text-left text-sm">
          <thead className="border-y border-neutral-200 bg-neutral-50 text-neutral-600">
            <tr>
              <th scope="col" className="px-6 py-3 sm:pl-8">Domain</th>
              <th scope="col" className="px-4 py-3">Domain ID</th>
              <th scope="col" className="px-4 py-3">Status</th>
              <th scope="col" className="w-1/2 px-4 py-3">DNS records</th>
              <th scope="col" className="px-6 py-3 text-right sm:pr-8">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200">
            {isPremium && domains.map((domain) => <DomainRow key={domain.id} domain={domain} />)}
            {(subLoading || domainsLoading) &&
              [0, 1].map((i) => (
                <tr key={i} aria-hidden="true">
                  <td className="px-6 py-4 sm:pl-8"><Skeleton className="h-4 w-40" /></td>
                  <td className="px-4 py-4"><Skeleton className="h-4 w-24" /></td>
                  <td className="px-4 py-4"><Skeleton className="h-6 w-20 rounded-full" /></td>
                  <td className="px-4 py-4">
                    <Skeleton className="h-4 w-full max-w-xs" />
                    <Skeleton className="mt-2 h-4 w-3/4 max-w-60" />
                  </td>
                  <td className="px-6 py-4 sm:pr-8"><Skeleton className="ml-auto size-9 rounded-lg" /></td>
                </tr>
              ))}
            {!(subLoading || domainsLoading) && (!isPremium || domains.length === 0) && (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-neutral-600 sm:px-8">
                  {!isPremium ? (
                    <Link href="/account/subscription" className="font-semibold text-[#2c5ff6] hover:underline">
                      Upgrade to Pro to add branded domains
                    </Link>
                  ) : isError ? "Could not load domains." : "No branded domains yet."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
        {(subLoading || domainsLoading) && <LoadingStatus label="Loading domains" />}
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby="add-domain-title"
        onCancel={(event) => {
          if (addDomain.isPending) event.preventDefault();
        }}
        onClose={() => {
          setHostname("");
          toast.dismiss("add-domain-error");
        }}
        className="m-auto max-h-[calc(100%_-_2rem)] w-[calc(100%_-_2rem)] max-w-md rounded-2xl border border-neutral-200 bg-white p-6 shadow-xl backdrop:bg-black/40"
      >
        <h2 id="add-domain-title" className="text-xl font-bold text-neutral-900">Add domain</h2>
        <form noValidate onSubmit={handleAdd} className="mt-5 space-y-4">
          <div>
            <label htmlFor="domain-hostname" className="mb-1 block text-sm font-semibold text-neutral-700">
              Domain
            </label>
            <input
              id="domain-hostname"
              type="text"
              placeholder="go.yourbrand.com"
              autoCapitalize="none"
              spellCheck={false}
              required
              value={hostname}
              onChange={(event) => setHostname(event.target.value)}
              disabled={addDomain.isPending}
              className="light-input w-full px-4 py-2.5"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              disabled={addDomain.isPending}
              className="light-input px-4 py-2.5 font-semibold disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!isPremium || addDomain.isPending}
              className="glass-btn px-4 py-2.5 font-semibold disabled:opacity-50"
            >
              <PendingAction pending={addDomain.isPending} label="Adding…">Add domain</PendingAction>
            </button>
          </div>
        </form>
        <Toaster id="add-domain" richColors />
      </dialog>
    </section>
  );
}

function DomainRow({ domain }: { domain: CustomDomain }) {
  const verify = useVerifyDomain();
  const remove = useRemoveDomain();
  const [showRecords, setShowRecords] = useState(false);
  const recordsId = `domain-records-${domain.id}`;

  return (
    <tr className="align-top">
      <th scope="row" className="break-all px-6 py-4 font-semibold text-neutral-900 sm:pl-8">
        {domain.hostname}
      </th>
      <td className="px-4 py-4">
        <CopyField label="Domain ID" value={domain.id} showLabel={false} />
      </td>
      <td className="px-4 py-4">
        <div className="flex flex-col items-start gap-1 whitespace-nowrap">
          {domain.verified ? (
            <>
              <Badge tone="success"><FiCheckCircle className="h-3 w-3" /> Verified</Badge>
              {domain.active && <Badge tone="success"><FiCheck className="h-3 w-3" /> Active</Badge>}
            </>
          ) : (
            <Badge tone="pending"><FiClock className="h-3 w-3" /> Pending verification</Badge>
          )}
        </div>
      </td>
      <td className="px-4 py-4">
        {domain.verified && (
          <button
            type="button"
            aria-controls={recordsId}
            aria-expanded={showRecords}
            aria-label={`${showRecords ? "Hide" : "Show"} DNS records for ${domain.hostname}`}
            onClick={() => setShowRecords(!showRecords)}
            className="light-input inline-flex items-center gap-2 px-3 py-2 font-semibold hover:bg-neutral-100"
          >
            {showRecords ? <FiEyeOff aria-hidden="true" /> : <FiEye aria-hidden="true" />}
            {showRecords ? "Hide records" : "Show records"}
          </button>
        )}
        <div id={recordsId} hidden={domain.verified && !showRecords} className={domain.verified ? "mt-3" : undefined}>
          {!domain.verified && (
            <p className="mb-3 text-xs text-neutral-600">
              Add these records at your DNS provider. We check every 30 seconds.
            </p>
          )}
          <ul className="space-y-2">
            {domain.records.map((record) => (
              <li key={record.type} className="space-y-2 rounded-lg border border-neutral-200 bg-neutral-50 p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-semibold text-neutral-900">{record.type}</span>
                  {record.verified ? (
                    <Badge tone="success"><FiCheck className="h-3 w-3" /> Verified</Badge>
                  ) : (
                    <Badge tone="pending">Not found</Badge>
                  )}
                </div>
                <CopyField label="Name" value={record.name} />
                <CopyField label="Value" value={record.value} />
              </li>
            ))}
          </ul>
        </div>
      </td>
      <td className="px-6 py-4 text-right sm:pr-8">
        <div className="flex justify-end gap-2 whitespace-nowrap">
          {!domain.verified && (
            <button
              type="button"
              onClick={() => verify.mutate(domain.id, {
                onError: (error) => toast.error(error.message),
              })}
              disabled={verify.isPending || remove.isPending}
              className="glass-btn inline-flex items-center gap-2 px-3 py-2 font-semibold disabled:opacity-50"
            >
              <PendingAction pending={verify.isPending} label="Checking DNS records">
                <FiRefreshCw aria-hidden="true" />
                Verify now
              </PendingAction>
            </button>
          )}
          <button
            type="button"
            onClick={() => remove.mutate(domain.id, {
              onError: (error) => toast.error(error.message),
            })}
            disabled={remove.isPending || verify.isPending}
            aria-label={`Remove ${domain.hostname}`}
            title="Remove"
            className="light-input p-2 text-red-600 hover:bg-neutral-100 disabled:opacity-50"
          >
            {remove.isPending ? <ProgressIndicator label="Removing domain" /> : <FiTrash2 className="h-4 w-4" />}
          </button>
        </div>
      </td>
    </tr>
  );
}

function Badge({ tone, children }: { tone: "success" | "pending"; children: React.ReactNode }) {
  return (
    <span
      className={`inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
        tone === "success" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
      }`}
    >
      {children}
    </span>
  );
}

function CopyField({
  label,
  value,
  showLabel = true,
}: {
  label: string;
  value: string;
  showLabel?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {
          toast.error(`Could not copy ${label.toLowerCase()}.`);
        }
      }}
      className="group min-w-0 text-left"
      title={`Copy ${label.toLowerCase()}`}
      aria-label={`Copy ${label.toLowerCase()}: ${value}`}
    >
      {showLabel && <span className="block text-xs text-neutral-400">{label}</span>}
      <span className="flex items-center gap-1.5 font-mono text-neutral-800">
        <span className="break-all">{value || "—"}</span>
        {copied ? (
          <FiCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
        ) : (
          <FiCopy className="h-3.5 w-3.5 shrink-0 text-neutral-400 group-hover:text-neutral-700" />
        )}
      </span>
    </button>
  );
}
