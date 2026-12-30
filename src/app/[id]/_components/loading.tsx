"use client";

import Script from "next/script";
import { useEffect } from "react";
import { REDIRECT_DELAY_SECONDS } from "@/lib/redirect-interstitial";

const ADSTERRA_CONTAINER = "container-9049c3c244f96a9f73fec77b523bbc33";
const ADSTERRA_SCRIPT = "https://pl28767194.profitableratecpmnetwork.com/9049c3c244f96a9f73fec77b523bbc33/invoke.js";

export default function RedirectLoading({ destination }: { destination: string }) {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      window.location.replace(destination);
    }, REDIRECT_DELAY_SECONDS * 1000);
    return () => window.clearTimeout(timer);
  }, [destination]);

  return (
    <main id="main-content" className="flex min-h-dvh items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-xl text-center">
        <div className="mx-auto mb-5 flex size-12 items-center justify-center rounded-xl bg-white/10">
          <span aria-hidden="true" className="size-7 animate-spin rounded-full border-2 border-white/20 border-t-blue-400" />
        </div>
        <div role="status" aria-live="polite">
          <h1 className="text-2xl font-bold text-white sm:text-3xl">Redirecting you…</h1>
          <p className="mt-3 text-sm text-white/70 sm:text-base">
            You will be taken to your destination in {REDIRECT_DELAY_SECONDS} seconds.
          </p>
        </div>
        <aside aria-label="Advertisement" className="mx-auto mt-8 w-full max-w-md overflow-hidden rounded-xl border border-white/10 p-4">
          <p className="mb-3 text-xs uppercase tracking-wide text-white/60">Advertisement</p>
          <div id={ADSTERRA_CONTAINER} className="w-full min-w-0" />
        </aside>
        <Script id="tinyur-redirect-adsterra" strategy="afterInteractive" async crossOrigin="anonymous" src={ADSTERRA_SCRIPT} />
        <noscript>
          <p className="mt-5 text-sm text-white/70">JavaScript is disabled. <a href={destination} className="text-blue-300 underline underline-offset-4">Continue to your destination</a>.</p>
        </noscript>
      </div>
    </main>
  );
}
