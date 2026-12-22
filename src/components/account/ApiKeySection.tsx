"use client";

import { PendingAction } from "@/components/ui/progress-indicator";
import { Skeleton, SkeletonGroup } from "@/components/ui/skeleton";
import { useState } from "react";
import { FaCheck, FaCopy } from "react-icons/fa6";
import { hasAdvancedPlanAccess } from "@/lib/plan-access";
import { useSubscription } from "@/hooks/useSubscription";
import { useApiKey, useGenerateApiKey, useRevokeApiKey } from "@/hooks/useApiKey";

export default function ApiKeySection() {
  const { data: apiKey, isLoading } = useApiKey();
  const { data: subscription } = useSubscription();
  const canGenerateKey = hasAdvancedPlanAccess(subscription);
  const generateKey = useGenerateApiKey();
  const revokeKey = useRevokeApiKey();

  const [revealedKey, setRevealedKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmingRevoke, setConfirmingRevoke] = useState(false);

  const hasKey = Boolean(apiKey);

  const handleGenerate = async () => {
    if (!canGenerateKey) return;
    setCopied(false);
    const result = await generateKey.mutateAsync();
    setRevealedKey(result.key);
  };

  const handleRevoke = async () => {
    await revokeKey.mutateAsync();
    setRevealedKey(null);
    setConfirmingRevoke(false);
  };

  const copyKey = async () => {
    if (!revealedKey) return;
    try {
      await navigator.clipboard.writeText(revealedKey);
    } catch {
      // ignore — the key is still selectable/visible in the box
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <section className="border border-neutral-200 bg-white shadow-sm rounded-2xl p-6 sm:p-8">
        <h2 className="text-xl font-bold text-neutral-900">API access</h2>
        <p className="mt-1 max-w-lg text-sm text-neutral-500">
          {canGenerateKey
            ? "Generate a personal API key to save short links to your account from scripts and apps."
            : "New API keys require Bulk & API or Enterprise."}
        </p>

        {isLoading ? (
          <SkeletonGroup label="Loading API key" className="mt-6">
            <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-2">
                  <Skeleton className="h-4 w-56 max-w-full" />
                  <Skeleton className="h-3 w-44" />
                </div>
                <div className="flex gap-2">
                  <Skeleton className="h-10 w-28 rounded-xl" />
                  <Skeleton className="h-10 w-24 rounded-xl" />
                </div>
              </div>
            </div>
          </SkeletonGroup>
        ) : (
          <div className="mt-6 space-y-4">
            {revealedKey && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                <p className="text-sm font-semibold text-amber-700">
                  Copy your key now — you won&apos;t be able to see it again.
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <code className="light-input flex-1 overflow-x-auto px-3 py-2.5 text-sm break-all text-neutral-900">
                    {revealedKey}
                  </code>
                  <button
                    type="button"
                    onClick={copyKey}
                    className="light-input shrink-0 p-2.5"
                    title="Copy"
                  >
                    {copied ? (
                      <FaCheck className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <FaCopy className="h-4 w-4 text-neutral-700" />
                    )}
                  </button>
                </div>
              </div>
            )}

            {hasKey && apiKey ? (
              <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <code className="text-sm text-neutral-700">{apiKey.maskedKey}</code>
                    <p className="mt-1 text-xs text-neutral-500">
                      Created {new Date(apiKey.createdAt).toLocaleDateString()}
                      {apiKey.lastUsedAt &&
                        ` · Last used ${new Date(apiKey.lastUsedAt).toLocaleDateString()}`}
                      {!apiKey.lastUsedAt && " · Never used"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {canGenerateKey && <button
                      type="button"
                      onClick={handleGenerate}
                      disabled={generateKey.isPending}
                      className="light-input px-4 py-2 text-sm font-semibold text-neutral-900 transition-colors hover:bg-neutral-100 disabled:opacity-60"
                    >
                      <PendingAction pending={generateKey.isPending} label="Regenerating…">Regenerate</PendingAction>
                    </button>}
                    {confirmingRevoke ? (
                      <button
                        type="button"
                        onClick={handleRevoke}
                        disabled={revokeKey.isPending}
                        className="rounded-xl bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 transition-colors hover:bg-red-100 disabled:opacity-60"
                      >
                        <PendingAction pending={revokeKey.isPending} label="Revoking…">Confirm revoke</PendingAction>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmingRevoke(true)}
                        className="px-4 py-2 text-sm font-semibold text-red-600 hover:text-red-700"
                      >
                        Revoke
                      </button>
                    )}
                  </div>
                </div>
                {confirmingRevoke && (
                  <p className="mt-3 text-xs text-neutral-500">
                    Any script using this key will stop working immediately.{" "}
                    <button
                      type="button"
                      onClick={() => setConfirmingRevoke(false)}
                      className="text-[#2c5ff6] hover:text-[#1f4cdb]"
                    >
                      Cancel
                    </button>
                  </p>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
                <p className="text-sm text-neutral-500">You don&apos;t have an API key yet.</p>
                {canGenerateKey && <button
                  type="button"
                  onClick={handleGenerate}
                  disabled={generateKey.isPending}
                  className="glass-btn mt-4 px-5 py-2.5 text-sm font-semibold disabled:opacity-60"
                >
                  <PendingAction pending={generateKey.isPending} label="Generating…">Generate API key</PendingAction>
                </button>}
              </div>
            )}

            {generateKey.isError && (
              <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">
                {generateKey.error instanceof Error
                  ? generateKey.error.message
                  : "Could not generate a key."}
              </p>
            )}
          </div>
        )}
      </section>

      <section className="border border-neutral-200 bg-white shadow-sm rounded-2xl p-6 sm:p-8">
        <h2 className="text-lg font-bold text-neutral-900">Using your key</h2>
        <p className="mt-1 text-sm text-neutral-500">
          Pass it as a Bearer token on{" "}
          <code className="text-neutral-700">POST /api/shorten</code> and the
          short link is saved to your account, just like shortening while
          signed in. Leave the header off and it works exactly as it does
          today. A wrong or revoked key gets rejected with an error rather
          than falling back to anonymous.
        </p>
        <pre className="mt-4 overflow-x-auto rounded-xl bg-neutral-900 p-4 text-xs text-neutral-100">
{`curl -X POST https://tinyur.in/api/shorten \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"url": "https://example.com/very-long-url"}'`}
        </pre>
      </section>
    </div>
  );
}
