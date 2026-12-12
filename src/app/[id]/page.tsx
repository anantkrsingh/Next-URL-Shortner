import { findPublicShortLink } from "@/lib/publicShortLinks";
import { registerRedirectClick } from "@/lib/registerRedirectClick";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const urlData = await findPublicShortLink(id);

  if (!urlData) notFound();

  await registerRedirectClick(urlData, await headers());
  redirect(urlData.originalUrl);
}
