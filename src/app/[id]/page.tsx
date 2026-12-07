import { prisma } from "@/lib/prisma";
import { recordClickForUrl } from "@/lib/analytics";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const urlData = await prisma.url.findFirst({
    where: { OR: [{ shortCode: id }, { customAlias: id }] },
    select: { id: true },
  });

  if (!urlData) {
    notFound();
  }

  return { robots: { index: false, follow: false } };
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const urlData = await prisma.url.findFirst({
    where: { OR: [{ shortCode: id }, { customAlias: id }] },
    select: { id: true, originalUrl: true, userId: true, prefix: true },
  });

  if (!urlData) {
    notFound();
  }

  const reqHeaders = await headers();
  void prisma.url
    .update({ where: { id: urlData.id }, data: { clicks: { increment: 1 } } })
    .catch(() => {});
  recordClickForUrl(urlData, reqHeaders);

  redirect(urlData.originalUrl);
}
