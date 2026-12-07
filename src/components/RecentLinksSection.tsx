"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { AnimatePresence, motion } from "motion/react";
import { FaCheck, FaCopy, FaQrcode } from "react-icons/fa6";
import { FaExternalLinkAlt } from "react-icons/fa";
import { FiEdit2, FiTrash2, FiX } from "react-icons/fi";
import { useCurrentUser } from "@/hooks/useAuth";
import { useAuthStore } from "@/store/useAuthStore";
import { useUsage } from "@/hooks/useAccount";
import { useSubscription } from "@/hooks/useSubscription";
import { useDomains } from "@/hooks/useDomains";
import { useDeletePrefixedUrl, useUpdatePrefixedUrl } from "@/hooks/usePremium";
import { useRecentLinks } from "@/hooks/useRecentLinks";

type DisplayRow = {
  id?: string;
  shortCode: string;
  customAlias?: string | null;
  prefix?: string | null;
  domainId?: string | null;
  shortUrl: string;
  originalUrl: string;
  createdAt: string;
};

export default function RecentLinksSection() {
  useCurrentUser(); // ensures the auth store is populated regardless of mount order
  const user = useAuthStore((s) => s.user);
  const { data: subscription } = useSubscription();
  const isPremium =
    !!user &&
    !!subscription &&
    subscription.plan !== "free" &&
    subscription.status === "active" &&
    (!subscription.currentPeriodEnd ||
      new Date(subscription.currentPeriodEnd) > new Date());

  const usageQuery = useUsage({ enabled: Boolean(user) });
  const { data: domains = [] } = useDomains(isPremium);
  const activeDomains = domains.filter((d) => d.verified && d.active);
  const updateLink = useUpdatePrefixedUrl();
  const deleteLink = useDeletePrefixedUrl();
  const { links: localLinks, loaded: localLoaded } = useRecentLinks();

  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [expandedCode, setExpandedCode] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editUrl, setEditUrl] = useState("");
  const [editPrefix, setEditPrefix] = useState("");
  const [editAlias, setEditAlias] = useState("");
  const [editDomainId, setEditDomainId] = useState("");
  const [qrCache, setQrCache] = useState<Record<string, string>>({});

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const rows: DisplayRow[] = user
    ? (usageQuery.data?.recentLinks ?? []).map((link) => {
        const code = link.customAlias || link.shortCode;
        const path = link.prefix ? `/${link.prefix}/${code}` : `/${code}`;
        const base = link.domainHostname
          ? `https://${link.domainHostname}`
          : origin;
        return {
          id: link.id,
          shortCode: link.shortCode,
          customAlias: link.customAlias,
          prefix: link.prefix,
          domainId: link.domainId,
          shortUrl: `${base}${path}`,
          originalUrl: link.originalUrl,
          createdAt: link.createdAt,
        };
      })
    : localLinks;

  const isLoading = user ? usageQuery.isLoading : !localLoaded;

  if (!isLoading && rows.length === 0) return null;

  const startEdit = (link: DisplayRow) => {
    if (!link.id) return;
    if (editingId === link.id) {
      setEditingId(null);
      return;
    }
    setEditingId(link.id);
    setEditUrl(link.originalUrl);
    setEditPrefix(link.prefix ?? "");
    setEditAlias(link.customAlias ?? "");
    setEditDomainId(link.domainId ?? "");
  };

  const handleSave = async (e: FormEvent, id: string) => {
    e.preventDefault();
    try {
      await updateLink.mutateAsync({
        id,
        originalUrl: editUrl.trim(),
        prefix: editPrefix.trim(),
        customAlias: editAlias.trim(),
        domainId: editDomainId,
      });
      setEditingId(null);
    } catch {
      // error shown via updateLink.error
    }
  };

  const copyLink = async (shortUrl: string, shortCode: string) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shortUrl);
      } else {
        const textArea = document.createElement("textarea");
        textArea.value = shortUrl;
        textArea.style.position = "fixed";
        textArea.style.left = "-999999px";
        textArea.style.top = "-999999px";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand("copy");
        document.body.removeChild(textArea);
      }
      setCopiedCode(shortCode);
      setTimeout(() => setCopiedCode((c) => (c === shortCode ? null : c)), 2000);
    } catch (err) {
      // No checkmark on failure; the link text stays selectable.
      console.error("Failed to copy:", err);
    }
  };

  const toggleQr = (shortUrl: string, shortCode: string) => {
    setExpandedCode((prev) => (prev === shortCode ? null : shortCode));

    if (!qrCache[shortCode]) {
      QRCode.toDataURL(shortUrl, {
        width: 240,
        margin: 1,
        color: { dark: "#0b1220", light: "#ffffff" },
      })
        .then((dataUrl) => setQrCache((prev) => ({ ...prev, [shortCode]: dataUrl })))
        .catch(() => {
          // Leave it unset — the panel just keeps its loading placeholder.
        });
    }
  };

  return (
    <div className="glass-panel mt-6 rounded-2xl p-5 sm:p-6">
      <h2 className="mb-4 text-lg font-bold text-white">Your Recent Links</h2>

      {isLoading ? (
        <p className="text-sm text-white/60">Loading…</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((link) => (
            <li
              key={link.shortCode}
              className="overflow-hidden rounded-xl border border-white/10 bg-white/5"
            >
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <a
                    href={link.shortUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 truncate font-semibold text-white hover:text-blue-200"
                  >
                    <span className="truncate">{link.shortUrl}</span>
                    <FaExternalLinkAlt className="h-3 w-3 shrink-0 text-white/60" />
                  </a>
                  <p className="truncate text-sm text-white/60">{link.originalUrl}</p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => copyLink(link.shortUrl, link.shortCode)}
                    className="glass-input p-3"
                    aria-label={copiedCode === link.shortCode ? "Copied" : `Copy ${link.shortUrl}`}
                    title="Copy"
                  >
                    {copiedCode === link.shortCode ? (
                      <FaCheck className="h-4 w-4 text-green-400" />
                    ) : (
                      <FaCopy className="h-4 w-4 text-white/80" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleQr(link.shortUrl, link.shortCode)}
                    aria-expanded={expandedCode === link.shortCode}
                    className={`glass-input p-3 ${
                      expandedCode === link.shortCode ? "bg-white/15" : ""
                    }`}
                    aria-label={`QR code for ${link.shortUrl}`}
                    title="QR code"
                  >
                    <FaQrcode className="h-4 w-4 text-white/80" />
                  </button>
                  {isPremium && link.id && (
                    <>
                      <button
                        type="button"
                        onClick={() => startEdit(link)}
                        className="glass-input p-3"
                        aria-label={`Edit ${link.shortUrl}`}
                        title="Edit link"
                      >
                        {editingId === link.id ? (
                          <FiX className="h-4 w-4 text-white/80" />
                        ) : (
                          <FiEdit2 className="h-4 w-4 text-white/80" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteLink.mutate(link.id!)}
                        disabled={deleteLink.isPending}
                        className="glass-input p-3 text-red-300 hover:bg-red-500/20 disabled:opacity-50"
                        aria-label={`Delete ${link.shortUrl}`}
                        title="Delete link"
                      >
                        <FiTrash2 className="h-4 w-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {isPremium && link.id && editingId === link.id && (
                <form
                  onSubmit={(e) => handleSave(e, link.id!)}
                  className="space-y-3 border-t border-white/10 bg-black/20 px-4 py-3"
                >
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <input
                      type="text"
                      value={editPrefix}
                      onChange={(e) => setEditPrefix(e.target.value)}
                      placeholder="Prefix (optional)"
                      className="glass-input px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      value={editAlias}
                      onChange={(e) => setEditAlias(e.target.value)}
                      placeholder="Custom alias (optional)"
                      className="glass-input px-3 py-2 text-sm"
                    />
                    {activeDomains.length > 0 && (
                      <select
                        value={editDomainId}
                        onChange={(e) => setEditDomainId(e.target.value)}
                        aria-label="Branded domain"
                        className="glass-input px-3 py-2 text-sm [&_option]:bg-neutral-900 [&_option]:text-white"
                      >
                        <option value="">Default domain</option>
                        {activeDomains.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.hostname}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="url"
                      value={editUrl}
                      onChange={(e) => setEditUrl(e.target.value)}
                      placeholder="https://..."
                      required
                      className="glass-input flex-1 px-3 py-2 text-sm"
                    />
                    <button
                      type="submit"
                      disabled={updateLink.isPending}
                      className="glass-btn px-4 py-2 text-sm font-semibold"
                    >
                      {updateLink.isPending ? "Saving…" : "Save"}
                    </button>
                  </div>
                  {updateLink.error && (
                    <p className="text-xs text-red-300">
                      {updateLink.error.message}
                    </p>
                  )}
                </form>
              )}

              <AnimatePresence initial={false}>
                {expandedCode === link.shortCode && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2, ease: "easeInOut" }}
                    className="overflow-hidden border-t border-white/10"
                  >
                    <div className="flex items-center gap-4 p-4">
                      <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-lg bg-white p-2">
                        {qrCache[link.shortCode] ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={qrCache[link.shortCode]}
                            alt={`QR code for ${link.shortUrl}`}
                            className="h-full w-full"
                          />
                        ) : (
                          <div className="h-full w-full animate-pulse rounded bg-gray-200" />
                        )}
                      </div>
                      {qrCache[link.shortCode] && (
                        <a
                          href={qrCache[link.shortCode]}
                          download={`${link.shortCode}-qr.png`}
                          className="text-sm font-semibold text-blue-300 hover:text-blue-200"
                        >
                          Download PNG
                        </a>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          ))}
        </ul>
      )}

      {!user && localLoaded && localLinks.length > 0 && (
        <p className="mt-4 text-xs text-white/60">
          Saved on this device only.{" "}
          <Link prefetch={false} href="/signup" className="text-blue-300 hover:text-blue-200">
            Create an account
          </Link>{" "}
          to keep your links anywhere you sign in.
        </p>
      )}
    </div>
  );
}
