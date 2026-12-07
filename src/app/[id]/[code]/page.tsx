import { prisma } from "@/lib/prisma";
import { recordClickForUrl } from "@/lib/analytics";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function SmsPrefixRedirectPage({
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
