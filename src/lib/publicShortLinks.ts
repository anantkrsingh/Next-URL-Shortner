import { prisma } from "@/lib/prisma";
import { isSiteRouteSegment } from "@/lib/reservedLinkSegments";

// URL rows created before prefix support can have either a null or a missing field.
const onSharedRoot = { OR: [{ prefix: null }, { prefix: { isSet: false } }] };

export async function findPublicShortLink(shortCode: string, prefix?: string) {
  if (!prefix && isSiteRouteSegment(shortCode)) return null;
  const scope = prefix ? { prefix: prefix.toLowerCase() } : onSharedRoot;
  const select = {
    id: true,
    shortCode: true,
    originalUrl: true,
    createdAt: true,
    clicks: true,
    userId: true,
    prefix: true,
    // Campaign labels and disabled state, used to build the redirect.
    campaignId: true,
    channel: true,
    partner: true,
    placement: true,
    disabledAt: true,
    campaign: true,
  } as const;

  const exact = await prisma.url.findFirst({ where: { ...scope, shortCode }, select });
  if (exact) return exact;

  return prisma.url.findFirst({ where: { ...scope, customAlias: shortCode }, select });
}
