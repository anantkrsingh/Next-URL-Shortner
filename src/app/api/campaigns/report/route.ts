import type { NextRequest } from "next/server";
import { requirePremiumUser } from "@/lib/premiumAuth";
import { prisma } from "@/lib/prisma";
import { buildDailyTimeline, countBy, resolveDateRange } from "@/lib/analytics";
import { reportMetrics } from "@/lib/campaigns";

export async function GET(request: NextRequest) {
  const auth = await requirePremiumUser(request);
  if ("error" in auth) return auth.error;
  const userId = auth.user.id;
  const params = request.nextUrl.searchParams;
  const campaignId = params.get("campaign");
  if (
    !campaignId ||
    !/^[a-f0-9]{24}$/.test(campaignId) ||
    !(await prisma.campaign.findFirst({ where: { id: campaignId, userId } }))
  ) {
    return Response.json({ error: "Campaign not found." }, { status: 404 });
  }
  const from = params.get("from"),
    to = params.get("to");
  const range = resolveDateRange(30, from, to);
  if (
    "error" in range ||
    !from ||
    !to ||
    range.since.toISOString().slice(0, 10) !== from ||
    range.until.toISOString().slice(0, 10) !== to ||
    range.periodDays > 366
  ) {
    return Response.json({ error: "Select up to 366 days in chronological order." }, { status: 400 });
  }
  const visits = await prisma.clickEvent.findMany({
    where: { userId, campaignId, createdAt: { gte: range.since, lte: range.until } },
    orderBy: { createdAt: "asc" },
    select: {
      urlId: true,
      createdAt: true,
      channel: true,
      partner: true,
      placement: true,
      country: true,
      deviceType: true,
      referrer: true,
      registrations: true,
      enquiries: true,
      conversions: { where: { userId }, select: { type: true } },
    },
  });
  const daily = new Map(buildDailyTimeline(visits).map((day) => [day.date, day.clicks]));
  const timeline = Array.from({ length: range.periodDays }, (_, i) => {
    const date = new Date(range.since.getTime() + i * 86400000).toISOString().slice(0, 10);
    return { date, clicks: daily.get(date) ?? 0 };
  });
  return Response.json({
    ...reportMetrics(visits),
    timeline,
    countries: countBy(visits.map((v) => v.country)),
    devices: countBy(visits.map((v) => v.deviceType)),
    referrers: countBy(visits.map((v) => v.referrer || "Direct / unknown")),
  });
}
