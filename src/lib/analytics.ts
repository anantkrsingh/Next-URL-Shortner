import { destination } from "./campaigns";
import type { Url, Campaign } from "../../generated/prisma";
import { createHash, randomBytes } from "node:crypto";
import { after } from "next/server";
import { prisma } from "@/lib/prisma";
import { hasPremium } from "@/lib/subscriptions";

export interface ParsedUserAgent {
  deviceType: "mobile" | "tablet" | "desktop" | "bot" | "unknown";
  os: string;
  browser: string;
}

export function parseUserAgent(ua: string | null | undefined): ParsedUserAgent {
  if (!ua) {
    return { deviceType: "unknown", os: "unknown", browser: "unknown" };
  }

  const lower = ua.toLowerCase();

  let deviceType: ParsedUserAgent["deviceType"] = "desktop";
  if (/bot|crawl|spider|slurp|curl|wget|python-requests|postman/i.test(ua)) {
    deviceType = "bot";
  } else if (/ipad|tablet|playbook|silk|(android(?!.*mobile))/i.test(ua)) {
    deviceType = "tablet";
  } else if (/mobile|iphone|ipod|android|blackberry|iemobile|opera mini/i.test(ua)) {
    deviceType = "mobile";
  }

  let os = "other";
  if (/windows nt/i.test(ua)) os = "Windows";
  else if (/iphone|ipad|ipod/i.test(ua)) os = "iOS";
  else if (/android/i.test(ua)) os = "Android";
  else if (/mac os x|macintosh/i.test(ua)) os = "macOS";
  else if (/linux/i.test(ua)) os = "Linux";

  let browser = "other";
  if (/edg\//i.test(ua)) browser = "Edge";
  else if (/opr\/|opera/i.test(ua)) browser = "Opera";
  else if (/chrome|crios/i.test(ua) && !/edg\//i.test(ua)) browser = "Chrome";
  else if (/firefox|fxios/i.test(ua)) browser = "Firefox";
  else if (/safari/i.test(ua) && !/chrome|crios/i.test(ua)) browser = "Safari";
  else if (lower.includes("curl")) browser = "curl";

  return { deviceType, os, browser };
}

function firstHeader(headers: Headers, names: string[]): string | null {
  for (const name of names) {
    const val = headers.get(name);
    if (val && val.trim()) return val.trim();
  }
  return null;
}

export function extractGeo(headers: Headers) {
  const country =
    firstHeader(headers, [
      "cf-ipcountry",
      "x-vercel-ip-country",
      "x-country-code",
      "x-geo-country",
    ]) ?? "unknown";

  const region = firstHeader(headers, [
    "x-vercel-ip-country-region",
    "cf-region-code",
    "x-geo-region",
  ]);

  const city = firstHeader(headers, [
    "x-vercel-ip-city",
    "cf-ipcity",
    "x-geo-city",
  ]);

  return { country, region, city };
}

export function extractReferrerHost(headers: Headers): string | null {
  const ref = firstHeader(headers, ["referer", "referrer"]);
  if (!ref) return null;
  try {
    return new URL(ref).hostname || ref;
  } catch {
    return ref.slice(0, 200);
  }
}

export function hashClientIp(headers: Headers): string | null {
  const forwarded = firstHeader(headers, ["x-forwarded-for", "cf-connecting-ip"]);
  const ip = forwarded ? forwarded.split(",")[0].trim() : null;
  if (!ip) return null;
  return createHash("sha256").update(ip).digest("hex").slice(0, 16);
}

export type RedirectableUrl = Pick<
  Url,
  "id" | "originalUrl" | "userId" | "prefix" | "channel" | "partner" | "placement"
> & { campaign: Campaign | null };

/**
 * Works out where to send a visitor (campaign links get UTM tags and, when conversion tracking
 * is on, an attribution ID) and records the detailed click event for paid owners. The caller is
 * responsible for the click counter (see registerRedirectClick).
 */
export async function redirectTarget(url: RedirectableUrl, headers: Headers) {
  const campaign = url.campaign?.userId === url.userId ? url.campaign : null;
  const target = campaign ? destination(url.originalUrl, campaign.name, url) : url.originalUrl;

  async function record() {
    if (!url.userId || !(await hasPremium(url.userId))) return target;
    const tracking = campaign && (campaign.registrations || campaign.enquiries)
      && await prisma.apiKey.findUnique({ where: { userId: url.userId }, select: { id: true } });
    const attributionId = tracking ? randomBytes(24).toString("hex") : null;
    await prisma.clickEvent.create({
      data: {
        urlId: url.id,
        userId: url.userId,
        prefix: url.prefix,
        ...extractGeo(headers),
        ...parseUserAgent(headers.get("user-agent")),
        referrer: extractReferrerHost(headers),
        ipHash: hashClientIp(headers),
        ...(campaign && {
          campaignId: campaign.id,
          channel: url.channel,
          partner: url.partner,
          placement: url.placement,
          attributionId,
          registrations: !!tracking && campaign.registrations,
          enquiries: !!tracking && campaign.enquiries,
        }),
      },
    });
    return attributionId && campaign
      ? destination(url.originalUrl, campaign.name, url, attributionId)
      : target;
  }

  const pending = record().catch(() => {
    console.error("Could not record click");
    return target;
  });
  if (!campaign) {
    // Plain links: a tracking failure or delay must not hold up the redirect.
    after(async () => { await pending; });
    return target;
  }
  // Never issue an attribution ID that the receiver cannot look up.
  return pending;
}

export function resolveDateRange(
  days = 30,
  from?: string | null,
  to?: string | null
): { since: Date; until: Date; periodDays: number } | { error: string } {
  if (from || to) {
    const since = from ? new Date(`${from}T00:00:00.000Z`) : new Date(0);
    const until = to ? new Date(`${to}T23:59:59.999Z`) : new Date();

    if (Number.isNaN(since.getTime()) || Number.isNaN(until.getTime())) {
      return { error: "Invalid date format; expected YYYY-MM-DD." };
    }
    if (since > until) {
      return { error: '"from" date must be before "to" date.' };
    }

    const periodDays = Math.max(
      1,
      Math.ceil((until.getTime() - since.getTime()) / (24 * 60 * 60 * 1000))
    );
    return { since, until, periodDays };
  }

  const clampedDays = Math.min(Math.max(days, 1), 365);
  const until = new Date();
  const since = new Date(until.getTime() - clampedDays * 24 * 60 * 60 * 1000);
  return { since, until, periodDays: clampedDays };
}

export function countBy(items: string[]): Array<{ name: string; count: number }> {
  const map = new Map<string, number>();
  for (const item of items) {
    const key = item || "unknown";
    map.set(key, (map.get(key) ?? 0) + 1);
  }
  return Array.from(map.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
}

export function buildDailyTimeline(
  events: Array<{ createdAt: Date }>
): Array<{ date: string; clicks: number }> {
  const map = new Map<string, number>();
  for (const e of events) {
    const date = e.createdAt.toISOString().slice(0, 10);
    map.set(date, (map.get(date) ?? 0) + 1);
  }
  return Array.from(map.entries()).map(([date, clicks]) => ({ date, clicks }));
}
