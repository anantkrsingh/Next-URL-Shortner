import { prisma } from "@/lib/prisma";
import cache from "@/lib/cache";
import { resolveRedirectViaPremium } from "@/lib/redirectProxy";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;

  const cachedUrl = await cache.get(id);
  if (!cachedUrl) {
    const urlData = await prisma.url.findUnique({
      where: { shortCode: id },
    });

    if (!urlData) {
      notFound();
    }

    await cache.set(id, urlData.originalUrl);
  }

  return { robots: { index: false, follow: false } };
}
function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  // Delegate to Tinyur-Premium so Redis caching + click_events analytics run on every click.
  const premiumResult = await resolveRedirectViaPremium(
    `/${encodeURIComponent(id)}`
  );
  if (premiumResult?.location) {
    redirect(premiumResult.location);
  }
  if (premiumResult?.status === 404) {
    notFound();
  }

  // Fallback to direct Prisma lookup if Tinyur-Premium is unreachable.
  const cachedUrl = await cache.get(id);
  if (cachedUrl) {
    await prisma.url.update({
      where: { shortCode: id },
      data: { clicks: { increment: 1 } },
    });
    redirect(cachedUrl as string);
  }

  const urlData = await prisma.url.findUnique({
    where: { shortCode: id },
  });

  if (!urlData) {
    notFound();
  }

  await cache.set(id, urlData.originalUrl);
  redirect(urlData.originalUrl);
}