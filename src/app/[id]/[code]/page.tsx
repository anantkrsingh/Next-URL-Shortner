import { findPublicShortLink } from "@/lib/publicShortLinks";
import { registerRedirectClick } from "@/lib/registerRedirectClick";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";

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

  await registerRedirectClick(urlData, await headers());
  redirect(urlData.originalUrl);
}
