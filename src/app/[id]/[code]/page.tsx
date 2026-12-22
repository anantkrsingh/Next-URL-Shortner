import { prisma } from "@/lib/prisma";
import { redirectTarget } from "@/lib/analytics";
import { isLinkDisabled } from "@/lib/campaigns";
import DisabledLink from "@/components/DisabledLink";
import type { Metadata } from "next";

export const metadata: Metadata = { robots: { index: false, follow: false } };
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function PrefixedRedirectPage({
  params,
}: {
  params: Promise<{ id: string; code: string }>;
}) {
  const { id: prefix, code } = await params;
  const normalizedPrefix = prefix.toLowerCase();

  const urlData = await prisma.url.findFirst({
    where: {
      prefix: normalizedPrefix,
      OR: [{ shortCode: code }, { customAlias: code }],
    },
    include: { campaign: true },
  });

  if (!urlData) {
    notFound();
  }
  if (isLinkDisabled(urlData)) return <DisabledLink />;

  redirect(await redirectTarget(urlData, await headers()));
}
