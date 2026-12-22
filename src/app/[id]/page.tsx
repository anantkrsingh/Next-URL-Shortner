import { prisma } from "@/lib/prisma";
import { redirectTarget } from "@/lib/analytics";
import { isLinkDisabled } from "@/lib/campaigns";
import DisabledLink from "@/components/DisabledLink";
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
    include: { campaign: true },
  });

  if (!urlData) {
    notFound();
  }
  if (isLinkDisabled(urlData)) return <DisabledLink />;

  redirect(await redirectTarget(urlData, await headers()));
}
