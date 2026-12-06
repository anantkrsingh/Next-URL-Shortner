"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { FiCheck, FiCopy, FiEdit2, FiLock, FiTrash2, FiX } from "react-icons/fi";
import { useSubscription } from "@/hooks/useSubscription";
import {
  useCreateSmsUrl,
  useDeleteSmsUrl,
  useSmsUrls,
  useUpdateSmsUrl,
  type SmsUrl,
} from "@/hooks/usePremium";

function useAppOrigin() {
  return useMemo(() => {
    if (typeof window !== "undefined") return window.location.origin;
    return process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  }, []);
}

export default function SmsLinksSection() {
  const { data: subscription, isLoading: subLoading } = useSubscription();
  const isPremium =
    !!subscription &&
    subscription.plan !== "free" &&
    subscription.status === "active" &&
    (!subscription.currentPeriodEnd ||
      new Date(subscription.currentPeriodEnd) > new Date());

  const { data: smsUrls = [], isLoading, error } = useSmsUrls(isPremium);
  const createSms = useCreateSmsUrl();

  const [prefix, setPrefix] = useState("");
  const [originalUrl, setOriginalUrl] = useState("");
  const [customAlias, setCustomAlias] = useState("");

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!prefix.trim() || !originalUrl.trim()) return;
    try {
      await createSms.mutateAsync({
        prefix: prefix.trim(),
        originalUrl: originalUrl.trim(),
        ...(customAlias.trim() ? { customAlias: customAlias.trim() } : {}),
      });
      setOriginalUrl("");
      setCustomAlias("");
    } catch {
      // shown below via createSms.error
    }
  }

  const appOrigin = useAppOrigin();
  const locked = subLoading || !isPremium;
  const previewPrefix = prefix.trim().toLowerCase() || "your-prefix";
  const previewCode = customAlias.trim() || "a1B2c";

  return (
    <div className="space-y-6">
      <section className="glass-panel rounded-2xl p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-white">SMS prefix links</h2>
            <p className="mt-1 max-w-lg text-sm text-white/60">
              Create compact, branded short links with your own URL prefix for
              SMS campaigns and transactional messages.
            </p>
          </div>
          {!isPremium && !subLoading && (
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/70">
              <FiLock className="h-3 w-3" /> Pro feature
            </span>
          )}
        </div>

        {!isPremium && !subLoading && (
          <div className="mt-5 rounded-xl border border-white/10 bg-white/5 p-4">
            <p className="text-sm text-white/80">
              Upgrade to Pro or Bulk to create and manage custom-prefixed SMS
              short links.
            </p>
            <Link
              href="/pricing"
              className="glass-btn mt-3 inline-block px-4 py-2 text-sm font-semibold"
            >
              View plans
            </Link>
          </div>
        )}

        <form onSubmit={handleCreate} className="mt-6 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-white/70">
                Your SMS prefix
              </label>
              <input
                type="text"
                placeholder="acme"
                value={prefix}
                onChange={(e) => setPrefix(e.target.value)}
                disabled={locked}
                required
                className={`w-full glass-input px-4 py-2.5 ${locked ? "opacity-60" : ""}`}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-white/70">
                Custom alias (optional)
              </label>
              <input
                type="text"
                placeholder="offer"
                value={customAlias}
                onChange={(e) => setCustomAlias(e.target.value)}
                disabled={locked}
                className={`w-full glass-input px-4 py-2.5 ${locked ? "opacity-60" : ""}`}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-white/70">
              Destination URL
            </label>
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                type="url"
                placeholder="https://yourbrand.com/promo"
                value={originalUrl}
                onChange={(e) => setOriginalUrl(e.target.value)}
                disabled={locked}
                required
                className={`w-full glass-input px-4 py-2.5 ${locked ? "opacity-60" : ""}`}
              />
              <button
                type="submit"
                disabled={locked || createSms.isPending}
                className={`glass-btn shrink-0 px-5 py-2.5 font-semibold ${locked ? "opacity-50" : ""}`}
              >
                {createSms.isPending ? "Creating…" : "Create SMS link"}
              </button>
            </div>
          </div>

          <p className="text-xs text-white/60">
            Preview:{" "}
            <span className="font-mono text-blue-200">
              {appOrigin}/{previewPrefix}/{previewCode}
            </span>
          </p>

          {createSms.error && (
            <p className="text-sm text-red-300">{createSms.error.message}</p>
          )}
        </form>
      </section>

      {isPremium && (
        <section className="glass-panel rounded-2xl p-6 sm:p-8">
          <h3 className="text-lg font-bold text-white">Your SMS links</h3>
          <p className="mt-1 text-sm text-white/60">
            Edit destinations or prefixes anytime — Redis cache updates
            immediately.
          </p>

          {error && (
            <p className="mt-4 rounded-lg bg-red-500/20 px-4 py-2 text-sm text-red-200">
              {error.message}
            </p>
          )}

          {isLoading ? (
            <p className="mt-4 text-sm text-white/60">Loading SMS links…</p>
          ) : smsUrls.length === 0 ? (
            <p className="mt-4 text-sm text-white/60">
              No SMS prefix links created yet.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {smsUrls.map((item) => (
                <SmsUrlRow key={item.id} item={item} />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

function SmsUrlRow({ item }: { item: SmsUrl }) {
  const appOrigin = useAppOrigin();
  const updateSms = useUpdateSmsUrl();
  const deleteSms = useDeleteSmsUrl();

  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editUrl, setEditUrl] = useState(item.originalUrl);
  const [editPrefix, setEditPrefix] = useState(item.prefix);

  const fullUrl = `${appOrigin}${item.path}`;

  async function handleCopy() {
    await navigator.clipboard.writeText(fullUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    try {
      await updateSms.mutateAsync({
        id: item.id,
        originalUrl: editUrl.trim(),
        prefix: editPrefix.trim(),
      });
      setEditing(false);
    } catch {
      // shown via updateSms.error
    }
  }

  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <a
            href={fullUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono text-sm font-semibold text-blue-200 hover:underline"
          >
            {fullUrl}
          </a>
          <p className="mt-0.5 truncate text-xs text-white/60">
            → {item.originalUrl}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold text-white/80">
            {item.clicks} clicks
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="rounded-lg bg-white/10 p-2 text-white/80 hover:bg-white/20"
            title="Copy SMS URL"
          >
            {copied ? (
              <FiCheck className="h-4 w-4 text-emerald-300" />
            ) : (
              <FiCopy className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="rounded-lg bg-white/10 p-2 text-white/80 hover:bg-white/20"
            title="Edit"
          >
            {editing ? (
              <FiX className="h-4 w-4" />
            ) : (
              <FiEdit2 className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => deleteSms.mutate(item.id)}
            disabled={deleteSms.isPending}
            className="rounded-lg bg-red-500/20 p-2 text-red-200 hover:bg-red-500/30 disabled:opacity-50"
            title="Delete"
          >
            <FiTrash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={editPrefix}
            onChange={(e) => setEditPrefix(e.target.value)}
            placeholder="prefix"
            className="glass-input px-3 py-2 text-sm sm:w-36"
            required
          />
          <input
            type="url"
            value={editUrl}
            onChange={(e) => setEditUrl(e.target.value)}
            placeholder="https://..."
            className="glass-input flex-1 px-3 py-2 text-sm"
            required
          />
          <button
            type="submit"
            disabled={updateSms.isPending}
            className="glass-btn px-4 py-2 text-sm font-semibold"
          >
            {updateSms.isPending ? "Saving…" : "Save"}
          </button>
        </form>
      )}
      {updateSms.error && (
        <p className="mt-2 text-xs text-red-300">{updateSms.error.message}</p>
      )}
    </div>
  );
}
