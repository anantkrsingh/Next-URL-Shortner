import { findPublicShortLink } from "@/lib/publicShortLinks";
import { registerRedirectClick } from "@/lib/registerRedirectClick";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import RedirectLoading from "../_components/loading";
import { REDIRECT_DELAY_SECONDS, shouldShowRedirectInterstitial } from "@/lib/redirect-interstitial";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function PrefixedRedirectPage({
  params,
}: {
  params: Promise<{ id: string; code: string }>;
}) {
  const { id: prefix, code } = await params;
  const urlData = await findPublicShortLink(code, prefix);

  if (!urlData) notFound();

  const requestHeaders = await headers();
  await registerRedirectClick(urlData, requestHeaders);

  if (shouldShowRedirectInterstitial(requestHeaders, urlData.originalUrl)) {
    return (
      <>
        <meta httpEquiv="refresh" content={`${REDIRECT_DELAY_SECONDS};url=${urlData.originalUrl}`} />
        <RedirectLoading destination={urlData.originalUrl} />
      </>
    );
  }

  redirect(urlData.originalUrl);
}
