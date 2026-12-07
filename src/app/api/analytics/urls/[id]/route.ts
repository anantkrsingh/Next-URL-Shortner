import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePremiumUser } from "@/lib/premiumAuth";
import {
  buildDailyTimeline,
  countBy,
  resolveDateRange,
} from "@/lib/analytics";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requirePremiumUser(request);
  if ("error" in auth) return auth.error;

  const { id } = await params;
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

  const isObjectId = /^[a-f\d]{24}$/i.test(id);
  const url = await prisma.url.findFirst({
    where: {
      userId: auth.user.id,
      OR: isObjectId
        ? [{ id }, { shortCode: id }]
        : [{ shortCode: id }, { customAlias: id }],
    },
    select: {
      id: true,
      shortCode: true,
      customAlias: true,
      prefix: true,
      originalUrl: true,
      clicks: true,
      createdAt: true,
    },
  });

  if (!url) {
    return NextResponse.json({ error: "Short URL not found." }, { status: 404 });
  }

  const events = await prisma.clickEvent.findMany({
    where: {
      urlId: url.id,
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
  });

  return NextResponse.json({
    periodDays: range.periodDays,
    url: {
      id: url.id,
      shortCode: url.shortCode,
      customAlias: url.customAlias,
      prefix: url.prefix,
      originalUrl: url.originalUrl,
      totalClicks: url.clicks,
      createdAt: url.createdAt,
    },
    periodClicks: events.length,
    timeline: buildDailyTimeline(events),
    countries: countBy(events.map((e) => e.country)),
    devices: countBy(events.map((e) => e.deviceType)),
    os: countBy(events.map((e) => e.os)),
    browsers: countBy(events.map((e) => e.browser)),
    referrers: countBy(events.map((e) => e.referrer ?? "direct")),
  });
}
