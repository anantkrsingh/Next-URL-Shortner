"use client";

import { useState } from "react";
import Link from "next/link";
import { CircularProgress } from "@mui/material";
import { FiLock } from "react-icons/fi";
import { analytics } from "../lib/firebase";
import { logEvent } from "firebase/analytics";
import { useShortenUrl, type ShortUrlResponse } from "@/hooks/useShorten";
import { useCreatePrefixedUrl } from "@/hooks/usePremium";
import { useSubscription } from "@/hooks/useSubscription";
import { useRecentLinks } from "@/hooks/useRecentLinks";
import { useAuthStore } from "@/store/useAuthStore";
import { useDomains } from "@/hooks/useDomains";
import ShortUrlResultCard from "./ShortUrlResultCard";

const DEFAULT_HOST = (process.env.NEXT_PUBLIC_APP_URL || "").replace(/^https?:\/\//, "");

export default function Short() {
  const [url, setUrl] = useState("");
  const [customAlias, setCustomAlias] = useState("");
  const [useCustomAlias, setUseCustomAlias] = useState(false);
  const [prefix, setPrefix] = useState("");
  const [usePrefix, setUsePrefix] = useState(false);
  const [domainId, setDomainId] = useState("");
  const [prefixedResult, setPrefixedResult] = useState<ShortUrlResponse | null>(null);

  const user = useAuthStore((s) => s.user);
  const { data: subscription } = useSubscription();
  const isPremium =
    !!user &&
    !!subscription &&
    subscription.plan !== "free" &&
    subscription.status === "active" &&
    (!subscription.currentPeriodEnd ||
      new Date(subscription.currentPeriodEnd) > new Date());

  const { data: domains = [] } = useDomains(!!user);
  const activeDomains = domains.filter((d) => d.verified && d.active);
  const { addLink } = useRecentLinks();
  const shortenMutation = useShortenUrl();
  const createPrefixedMutation = useCreatePrefixedUrl();

  const isPrefixMode = isPremium && usePrefix && !!prefix.trim();
  const shortUrl = prefixedResult ?? shortenMutation.data ?? null;
  const loading = shortenMutation.isPending || createPrefixedMutation.isPending;
  const activeError = createPrefixedMutation.error ?? shortenMutation.error;
  const error = activeError instanceof Error ? activeError.message : "";

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPrefixedResult(null);

    const validDomain = activeDomains.find((d) => d.id === domainId);

    if (isPrefixMode) {
      createPrefixedMutation.mutate(
        {
          originalUrl: url,
          prefix: prefix.trim(),
          ...(useCustomAlias && customAlias.trim()
            ? { customAlias: customAlias.trim() }
            : {}),
          ...(validDomain ? { domainId: validDomain.id } : {}),
        },
        {
          onSuccess: (res) => {
            const origin =
              typeof window !== "undefined" ? window.location.origin : "";
            const base = res.domainHostname
              ? `https://${res.domainHostname}`
              : origin;
            setPrefixedResult({
              originalUrl: res.originalUrl,
              shortCode: res.shortCode,
              shortUrl: `${base}${res.path}`,
            });
          },
        }
      );
      return;
    }

    const requestBody: { url: string; customAlias?: string; domainId?: string } = { url };
    if (useCustomAlias && customAlias.trim()) {
      requestBody.customAlias = customAlias.trim();
    }
    if (validDomain) {
      requestBody.domainId = validDomain.id;
    }

    // Add analytics
    if (analytics) {
      logEvent(analytics, "short_url_created", {
        url,
        customAlias,
        useCustomAlias,
      });
    }

    shortenMutation.mutate(requestBody, {
      onSuccess: (result) => {
        // Signed-in users' links already come from the database (see
        // RecentLinksSection); anonymous ones are only remembered locally.
        if (!user) addLink(result);
      },
    });
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white mb-3 text-center drop-shadow-lg">
        Shorten Your URL
      </h1>
      <p className="text-white/90 text-center mb-8 text-base sm:text-lg drop-shadow-md">
        Fast, free, and privacy-friendly URL shortening
      </p>
      
      <div className="rounded-3xl p-4 sm:p-8">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="long-url"
              className="mb-1.5 block text-sm font-semibold text-white/90 drop-shadow-md"
            >
              Long URL
            </label>
            <input
              id="long-url"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Paste your URL here"
              required
              className="glass-input w-full min-h-[56px] h-[56px] px-4"
            />
          </div>

          {activeDomains.length > 0 && (
            <div>
              <label
                htmlFor="short-domain"
                className="mb-1.5 block text-sm font-semibold text-white/90 drop-shadow-md"
              >
                Domain
              </label>
              <select
                id="short-domain"
                value={domainId}
                onChange={(e) => setDomainId(e.target.value)}
                className="glass-input w-full min-h-[56px] h-[56px] px-4 [&_option]:bg-neutral-900 [&_option]:text-white"
              >
                <option value="">{DEFAULT_HOST || "Default domain"}</option>
                {activeDomains.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.hostname}
                  </option>
                ))}
              </select>
            </div>
          )}

          {usePrefix && isPremium && (
            <input
              type="text"
              value={prefix}
              onChange={(e) => setPrefix(e.target.value)}
              placeholder="Link prefix (e.g. brand)"
              pattern="[a-zA-Z0-9_-]{2,20}"
              title="2-20 characters: letters, numbers, hyphens, or underscores"
              className="glass-input w-full min-h-[56px] h-[56px] px-4"
            />
          )}

          {useCustomAlias && (
            <input
              type="text"
              value={customAlias}
              onChange={(e) => setCustomAlias(e.target.value)}
              placeholder="Custom alias (optional)"
              pattern="[a-zA-Z0-9_-]+"
              className="glass-input w-full min-h-[56px] h-[56px] px-4"
            />
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setUseCustomAlias(!useCustomAlias)}
              className="text-white hover:text-blue-200 font-medium text-sm transition-colors drop-shadow-md"
            >
              {useCustomAlias ? "Hide" : "Use"} custom alias
            </button>

            {isPremium ? (
              <button
                type="button"
                onClick={() => setUsePrefix(!usePrefix)}
                className="text-white hover:text-blue-200 font-medium text-sm transition-colors drop-shadow-md"
              >
                {usePrefix ? "Hide" : "Use"} link prefix
              </button>
            ) : (
              <Link
                href="/pricing"
                className="inline-flex items-center gap-1.5 text-white/75 hover:text-blue-200 font-medium text-sm transition-colors drop-shadow-md"
              >
                <FiLock className="h-3.5 w-3.5" /> Link prefix (Pro)
              </Link>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="glass-btn relative overflow-hidden w-full min-h-[56px] h-[56px] font-semibold disabled:opacity-50"
          >
            <span className="relative z-10">
              {loading ? <CircularProgress size={20} sx={{ color: "white" }} /> : "Shorten"}
            </span>
          </button>
        </form>

        {shortUrl && <ShortUrlResultCard result={shortUrl} />}

        {error && (
          <div className="mt-4 p-4 bg-red-500/90 backdrop-blur-md border border-red-400/50 rounded-xl text-white text-sm font-medium">
            {error}
          </div>
        )}
      </div>

      <p className="mt-6 text-center text-white/90 text-sm max-w-xl mx-auto drop-shadow-md">
        TinyUR is a free tool to shorten URLs and generate short links. Paste any long link to get a short one that is easy to share.
      </p>

    </div>
  );
}
