export type Labels = { channel: string | null; partner: string | null; placement: string | null };
export type Tracking = { registrations: boolean; enquiries: boolean };
export type Campaign = Tracking & {
  id: string;
  name: string;
  description: string | null;
  channels: string[];
  disabledAt?: string | null;
};

export const channelLimits = { count: 30, length: 50, description: 500 };

/**
 * Trim, drop blanks and remove case-insensitive duplicates (channels become lowercase
 * utm_source, so "Email" and "email" are the same). Returns null when the input is invalid.
 */
export function cleanChannels(input: unknown): string[] | null {
  if (!Array.isArray(input)) return null;
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of input) {
    if (typeof item !== "string") return null;
    const name = item.trim().replace(/\s+/g, " ");
    if (!name) continue;
    if (name.length > channelLimits.length) return null;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(name);
  }
  return out.length > channelLimits.count ? null : out;
}
export type CampaignLink = Labels & {
  id: string;
  campaignId: string | null;
  shortUrl: string;
  originalUrl: string;
  clicks: number;
  disabled: boolean;
};

/** A link stops redirecting when it, or the campaign that owns it, is disabled. */
export function isLinkDisabled(url: {
  disabledAt?: Date | null;
  userId: string | null;
  campaign?: { userId: string; disabledAt?: Date | null } | null;
}) {
  return !!url.disabledAt || (!!url.campaign?.disabledAt && url.campaign.userId === url.userId);
}

export function destination(raw: string, campaign: string, labels: Labels, token?: string) {
  const url = new URL(raw);
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("Use an HTTP or HTTPS URL.");
  const channel = labels.channel?.toLowerCase() || "unknown";
  url.searchParams.set("utm_source", channel);
  url.searchParams.set("utm_medium", labels.placement ? "qr" : channel);
  url.searchParams.set("utm_campaign", campaign);
  url.searchParams.delete("tinyur_id");
  if (token) url.searchParams.set("tinyur_id", token);
  return url.href;
}

export const windowDays = 30;

export function validEvent(body: unknown): body is {
  attributionId: string;
  type: "registration" | "enquiry";
  externalEventId: string;
} {
  if (!body || typeof body !== "object" || Object.keys(body).length !== 3) return false;
  const event = body as Record<string, unknown>;
  return (
    typeof event.attributionId === "string" &&
    /^[a-f0-9]{48}$/.test(event.attributionId) &&
    (event.type === "registration" || event.type === "enquiry") &&
    typeof event.externalEventId === "string" &&
    /^[a-zA-Z0-9_-]{1,128}$/.test(event.externalEventId)
  );
}

export function eligibleAt(createdAt: Date, now: number) {
  const age = now - createdAt.getTime();
  return age >= 0 && age < windowDays * 86400000;
}

type Visit = Labels & {
  urlId: string;
  registrations: boolean | null;
  enquiries: boolean | null;
  conversions: { type: string }[];
};

function totals() {
  return {
    clicks: 0,
    registrations: { events: 0, converted: 0, eligible: 0 },
    enquiries: { events: 0, converted: 0, eligible: 0 },
  };
}

export type Metrics = ReturnType<typeof totals>;
export const dimensions = {
  channel: "Channel",
  partner: "Partner / exhibitor",
  placement: "QR placement",
  urlId: "Link",
};

function compare(visits: Visit[], dimension?: keyof typeof dimensions) {
  const groups = new Map<string, Metrics>();
  for (const visit of visits) {
    const key = dimension ? visit[dimension] || "Unassigned" : "Total";
    const row = groups.get(key) ?? totals();
    groups.set(key, row);
    row.clicks++;
    for (const field of ["registrations", "enquiries"] as const) {
      if (!visit[field]) continue;
      const metric = row[field];
      metric.eligible++;
      const type = field === "registrations" ? "registration" : "enquiry";
      const count = visit.conversions.filter((event) => event.type === type).length;
      metric.events += count;
      if (count) metric.converted++;
    }
  }
  return Array.from(groups, ([name, metrics]) => ({ name, ...metrics }));
}

export function reportMetrics(visits: Visit[]) {
  return {
    total: compare(visits)[0] ?? totals(),
    channel: compare(visits, "channel"),
    partner: compare(visits, "partner"),
    placement: compare(visits, "placement"),
    urlId: compare(visits, "urlId"),
  };
}
