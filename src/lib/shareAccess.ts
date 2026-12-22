import { buildDailyTimeline } from "@/lib/analytics";
import { prisma } from "@/lib/prisma";
import { getAppUrl } from "@/lib/auth";
import { shortPath } from "@/lib/prefixUrls";
import { metrics, type Metric } from "@/lib/sharing";
import type { Tracking } from "@/lib/campaigns";

export function allowedMetrics(campaign: Tracking, hasKey: boolean) {
  return metrics.filter((m) => (m !== "registrations" && m !== "enquiries") || (hasKey && campaign[m]));
}

export async function activeShares(filter: { email: string } | { id: string }) {
  const grants = await prisma.analyticsShare.findMany({
    where: { ...filter, delivered: true, OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] },
    include: {
      url: {
        select: {
          userId: true,
          campaignId: true,
          domainId: true,
          prefix: true,
          customAlias: true,
          shortCode: true,
          campaign: { select: { userId: true, registrations: true, enquiries: true } },
        },
      },
    },
  });
  // The assignment and owner must still match the original invitation.
  const current = grants.filter(
    (g) =>
      g.url.userId === g.ownerId &&
      g.url.campaignId === g.campaignId &&
      g.url.campaign?.userId === g.ownerId,
  );
  const domains = await prisma.domain.findMany({
    where: { id: { in: current.flatMap((g) => (g.url.domainId ? [g.url.domainId] : [])) } },
    select: { id: true, userId: true, hostname: true },
  });
  return current.map((g) => {
    const host = domains.find((d) => d.id === g.url.domainId && d.userId === g.ownerId);
    const shortUrl = (host ? "https://" + host.hostname : getAppUrl()) + shortPath(g.url);
    return { ...g, shortUrl };
  });
}

export async function partnerReport(grant: Awaited<ReturnType<typeof activeShares>>[number]) {
  const { ownerId: userId, urlId, campaignId } = grant;
  const hasKey = await prisma.apiKey.findUnique({ where: { userId }, select: { id: true } });
  const visible = allowedMetrics(grant.url.campaign!, !!hasKey).filter((m) => grant.metrics.includes(m));
  const where = { userId, urlId, campaignId };
  const result: Partial<Record<Metric, number | null | { label: string; count: number }[]>> = {};
  await Promise.all(
    visible.map(async (metric) => {
      if (metric === "clicks") {
        result.clicks = await prisma.clickEvent.count({ where });
      } else if (metric === "registrations" || metric === "enquiries") {
        const eligible = { ...where, [metric]: true };
        const exists = await prisma.clickEvent.findFirst({ where: eligible, select: { id: true } });
        result[metric] = exists
          ? await prisma.conversion.count({
              where: {
                userId,
                type: metric === "registrations" ? "registration" : "enquiry",
                click: { is: eligible },
              },
            })
          : null;
      } else if (metric === "timeline") {
        const events = await prisma.clickEvent.findMany({
          where,
          select: { createdAt: true },
          orderBy: { createdAt: "asc" },
        });
        result.timeline = buildDailyTimeline(events).map((d) => ({ label: d.date, count: d.clicks }));
      } else {
        const field = metric === "device" ? "deviceType" : metric;
        const groups = await prisma.clickEvent.groupBy({ by: [field], where, _count: { _all: true } });
        result[metric] = groups
          .map((row) => ({
            label: row[field] || (metric === "referrer" ? "Direct / unknown" : "Unknown"),
            count: row._count._all,
          }))
          .sort((a, b) => b.count - a.count);
      }
    }),
  );
  return result;
}
