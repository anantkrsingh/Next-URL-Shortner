import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const sessionUser = await getCurrentUser();
  if (!sessionUser) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const [totalLinks, linksThisMonth, clicksAgg, recentLinks, domains] =
    await Promise.all([
      prisma.url.count({ where: { userId: sessionUser.id } }),
      prisma.url.count({
        where: { userId: sessionUser.id, createdAt: { gte: startOfMonth } },
      }),
      prisma.url.aggregate({
        where: { userId: sessionUser.id },
        _sum: { clicks: true },
      }),
      prisma.url.findMany({
        where: { userId: sessionUser.id },
        orderBy: { createdAt: "desc" },
        take: 10,
        select: {
          id: true,
          shortCode: true,
          customAlias: true,
          prefix: true,
          domainId: true,
          originalUrl: true,
          clicks: true,
          createdAt: true,
        },
      }),
      prisma.domain.findMany({
        where: { userId: sessionUser.id },
        select: { id: true, hostname: true },
      }),
    ]);

  const domainMap = new Map(domains.map((d) => [d.id, d.hostname]));

  return NextResponse.json({
    totalLinks,
    linksThisMonth,
    totalClicks: clicksAgg._sum.clicks ?? 0,
    recentLinks: recentLinks.map((link) => ({
      ...link,
      domainHostname: link.domainId
        ? (domainMap.get(link.domainId) ?? null)
        : null,
    })),
  });
}
