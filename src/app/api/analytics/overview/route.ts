import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePremiumUser } from "@/lib/premiumAuth";
import {
  buildDailyTimeline,
  countBy,
  resolveDateRange,
} from "@/lib/analytics";

export async function GET(request: NextRequest) {
  const auth = await requirePremiumUser(request);
  if ("error" in auth) return auth.error;

  const { searchParams } = request.nextUrl;
  const daysParam = searchParams.get("days");
  const parsedDays = daysParam ? Number.parseInt(daysParam, 10) : 30;
  const range = resolveDateRange(
    Number.isFinite(parsedDays) ? parsedDays : 30,
    searchParams.get("from"),
    searchParams.get("to")
  );
  if ("error" in range) {
    return NextResponse.json({ error: range.error }, { status: 400 });
  }

  const [urls, events] = await Promise.all([
    prisma.url.findMany({
      where: { userId: auth.user.id },
      select: {
        id: true,
        shortCode: true,
        customAlias: true,
        prefix: true,
        originalUrl: true,
        clicks: true,
        createdAt: true,
      },
      orderBy: { clicks: "desc" },
    }),
    prisma.clickEvent.findMany({
      where: {
        userId: auth.user.id,
        createdAt: { gte: range.since, lte: range.until },
      },
      select: {
        country: true,
        deviceType: true,
        os: true,
        browser: true,
        referrer: true,
        createdAt: true,
      },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const totalClicks = urls.reduce((sum, u) => sum + u.clicks, 0);

  return NextResponse.json({
    periodDays: range.periodDays,
    totalLinks: urls.length,
    prefixedLinks: urls.filter((u) => !!u.prefix).length,
    totalClicks,
    periodClicks: events.length,
    topLinks: urls.slice(0, 10),
    timeline: buildDailyTimeline(events),
    countries: countBy(events.map((e) => e.country)),
    devices: countBy(events.map((e) => e.deviceType)),
    os: countBy(events.map((e) => e.os)),
    browsers: countBy(events.map((e) => e.browser)),
    referrers: countBy(events.map((e) => e.referrer ?? "direct")),
  });
}
