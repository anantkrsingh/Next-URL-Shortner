"use client";

import { useState } from "react";
import Link from "next/link";
import { CircularProgress } from "@mui/material";
import { FiAlertCircle, FiArrowRight, FiChevronDown, FiEdit3, FiHash, FiLink, FiLock } from "react-icons/fi";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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

  const selectedHost =
    activeDomains.find((d) => d.id === domainId)?.hostname || DEFAULT_HOST || "tinyur.in";

  return (
    <div className="w-full max-w-2xl mx-auto">
      <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-neutral-900 mb-3 text-center">
        Shorten Your URL
      </h1>
      <p className="text-neutral-600 text-center mb-8 text-base sm:text-lg">
        Fast, free, and privacy-friendly URL shortening
      </p>

      <Card className="mx-auto max-w-lg gap-5 border-neutral-200 bg-white p-5 text-neutral-900 shadow-sm sm:p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="long-url" className="mb-1.5 block text-sm font-medium text-neutral-700">
              Long URL
            </label>
            <div className="relative">
              <FiLink className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-neutral-400" aria-hidden />
              <input
                id="long-url"
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com/a-very-long-link"
                required
                className="light-input h-12 w-full pr-4 pl-11"
              />
            </div>
          </div>

          {activeDomains.length > 0 && (
            <div>
              <label htmlFor="short-domain" className="mb-1.5 block text-sm font-medium text-neutral-700">
                Domain
              </label>
              <div className="relative">
                <select
                  id="short-domain"
                  value={domainId}
                  onChange={(e) => setDomainId(e.target.value)}
                  className="light-input h-12 w-full appearance-none pl-4 pr-10 forced-colors:appearance-auto"
                >
                  <option value="">{DEFAULT_HOST || "Default domain"}</option>
                  {activeDomains.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.hostname}
                    </option>
                  ))}
                </select>
                <FiChevronDown aria-hidden="true" className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-neutral-600 forced-colors:hidden" />
              </div>
            </div>
          )}

          {/* Option chips */}
          <div className="flex flex-wrap items-center gap-2">
            <OptionChip active={useCustomAlias} onClick={() => setUseCustomAlias(!useCustomAlias)}>
              <FiEdit3 className="h-3.5 w-3.5" aria-hidden /> Custom alias
            </OptionChip>
            {isPremium ? (
              <OptionChip active={usePrefix} onClick={() => setUsePrefix(!usePrefix)}>
                <FiHash className="h-3.5 w-3.5" aria-hidden /> Link prefix
              </OptionChip>
            ) : (
              <Link
                href="/pricing"
                className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-500 transition-colors hover:border-[#2c5ff6] hover:text-[#2c5ff6]"
              >
                <FiLock className="h-3.5 w-3.5" aria-hidden /> Link prefix
                <span className="rounded-full bg-[#2c5ff6]/10 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-[#2c5ff6] uppercase">
                  Pro
                </span>
              </Link>
            )}
          </div>

          {usePrefix && isPremium && (
            <input
              type="text"
              value={prefix}
              onChange={(e) => setPrefix(e.target.value)}
              placeholder="Link prefix (e.g. brand)"
              aria-label="Link prefix"
              pattern="[a-zA-Z0-9_-]{2,20}"
              title="2-20 characters: letters, numbers, hyphens, or underscores"
              className="light-input h-12 w-full px-4"
            />
          )}

          {useCustomAlias && (
            <div className="light-input flex h-12 items-center overflow-hidden focus-within:border-[#2c5ff6] focus-within:shadow-[0_0_0_3px_rgba(44,95,246,0.2)]">
              <span className="flex h-full shrink-0 items-center border-r border-neutral-200 bg-neutral-50 px-3 text-sm text-neutral-500">
                {selectedHost}/
              </span>
              <input
                type="text"
                value={customAlias}
                onChange={(e) => setCustomAlias(e.target.value)}
                placeholder="my-alias"
                aria-label="Custom alias"
                pattern="[a-zA-Z0-9_-]+"
                className="h-full min-w-0 flex-1 bg-transparent px-3 text-neutral-900 placeholder:text-neutral-400 focus:outline-none"
              />
            </div>
          )}

          <Button type="submit" disabled={loading} className="group w-full gap-0">
            {loading ? (
              <CircularProgress size={20} sx={{ color: "white" }} />
            ) : (
              <>
                Shorten
                <span className="inline-flex max-w-0 -translate-x-1 overflow-hidden opacity-0 transition-all duration-500 ease-out group-hover:ml-2 group-hover:max-w-4 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:ml-2 group-focus-visible:max-w-4 group-focus-visible:translate-x-0 group-focus-visible:opacity-100">
                  <FiArrowRight className="h-4 w-4" aria-hidden />
                </span>
              </>
            )}
          </Button>
        </form>

        {error && (
          <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <FiAlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            {error}
          </div>
        )}

        {shortUrl && <ShortUrlResultCard result={shortUrl} />}
      </Card>

      <p className="mt-6 text-center text-neutral-500 text-sm max-w-xl mx-auto">
        TinyUR is a free tool to shorten URLs and generate short links. Paste any long link to get a short one that is easy to share.
      </p>
    </div>
  );
}

function OptionChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
        active
          ? "border-[#2c5ff6]/30 bg-[#2c5ff6]/10 text-[#2c5ff6]"
          : "border-neutral-200 text-neutral-700 hover:bg-neutral-50"
      }`}
    >
      {children}
    </button>
  );
}
