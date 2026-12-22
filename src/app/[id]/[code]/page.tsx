import { findPublicShortLink } from "@/lib/publicShortLinks";
import { registerRedirectClick } from "@/lib/registerRedirectClick";
import { isLinkDisabled } from "@/lib/campaigns";
import DisabledLink from "@/components/DisabledLink";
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
  if (isLinkDisabled(urlData)) return <DisabledLink />;

  redirect(await registerRedirectClick(urlData, await headers()));
}
