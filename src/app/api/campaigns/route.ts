import { requirePremiumUser } from "@/lib/premiumAuth";
import { getAppUrl } from "@/lib/auth";
import { shortPath } from "@/lib/prefixUrls";
import { prisma } from "@/lib/prisma";
import { channelLimits, cleanChannels } from "@/lib/campaigns";

export async function GET(request: Request) {
  const auth = await requirePremiumUser(request);
  if ("error" in auth) return auth.error;
  const userId = auth.user.id;
  const [campaigns, urls, domains, key] = await Promise.all([
    prisma.campaign.findMany({ where: { userId }, orderBy: { id: "desc" } }),
    prisma.url.findMany({ where: { userId }, orderBy: { createdAt: "desc" } }),
    prisma.domain.findMany({
      where: { userId },
      select: { id: true, hostname: true, active: true, verified: true },
    }),
    prisma.apiKey.findUnique({ where: { userId }, select: { id: true } }),
  ]);
  const hosts = new Map(domains.map((d) => [d.id, d.hostname]));
  const links = urls.map((url) => {
    const host = url.domainId && hosts.get(url.domainId);
    const shortUrl = (host ? "https://" + host : getAppUrl()) + shortPath(url);
    const { id, campaignId, originalUrl, channel, partner, placement } = url;
    return {
      id,
      campaignId,
      shortUrl,
      originalUrl,
      channel,
      partner,
      placement,
      clicks: url.clicks,
      disabled: !!url.disabledAt,
    };
  });
  return Response.json({
    // Older campaigns predate description and channels.
    campaigns: campaigns.map((c) => ({ ...c, description: c.description ?? null, channels: c.channels ?? [] })),
    links,
    domains: domains.filter((d) => d.active && d.verified),
    defaultHost: new URL(getAppUrl()).host,
    hasKey: !!key,
  });
}

export async function POST(request: Request) {
  const auth = await requirePremiumUser(request);
  if ("error" in auth) return auth.error;
  const userId = auth.user.id;
  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (!name || name.length > 100) {
    return Response.json({ error: "Provide a campaign name of up to 100 characters." }, { status: 400 });
  }
  if (body.description != null && typeof body.description !== "string") {
    return Response.json({ error: "The description must be text." }, { status: 400 });
  }
  const description = (body.description ?? "").trim();
  if (description.length > channelLimits.description) {
    return Response.json(
      { error: `Keep the description under ${channelLimits.description} characters.` },
      { status: 400 },
    );
  }
  const channels = body.channels === undefined ? undefined : cleanChannels(body.channels);
  if (channels === null) {
    return Response.json(
      { error: `Use up to ${channelLimits.count} channels of at most ${channelLimits.length} characters.` },
      { status: 400 },
    );
  }
  // Outcome tracking is optional and no longer set from the dashboard; when omitted,
  // an existing campaign keeps its settings and a new one tracks clicks only.
  const flags = ["registrations", "enquiries"] as const;
  if (flags.some((f) => body[f] !== undefined && typeof body[f] !== "boolean")) {
    return Response.json({ error: "Tracking settings must be true or false." }, { status: 400 });
  }
  const { registrations, enquiries, id } = body as {
    registrations?: boolean;
    enquiries?: boolean;
    id?: unknown;
  };
  if (
    (registrations || enquiries) &&
    !(await prisma.apiKey.findUnique({ where: { userId }, select: { id: true } }))
  ) {
    return Response.json({ error: "Create an API key before enabling tracking." }, { status: 400 });
  }
  if (id !== undefined) {
    if (
      typeof id !== "string" ||
      !/^[a-f0-9]{24}$/.test(id) ||
      !(await prisma.campaign.findFirst({ where: { userId, id } }))
    ) {
      return Response.json({ error: "Campaign not found." }, { status: 404 });
    }
    return Response.json(
      // Renaming changes utm_campaign for future clicks only.
      await prisma.campaign.update({
        where: { id, userId },
        data: {
          name,
          registrations,
          enquiries,
          channels,
          ...(body.description !== undefined && { description: description || null }),
        },
      }),
    );
  }
  return Response.json(
    await prisma.campaign.create({
      data: {
        userId,
        name,
        description: description || null,
        channels: channels ?? [],
        registrations: registrations ?? false,
        enquiries: enquiries ?? false,
      },
    }),
    { status: 201 },
  );
}

async function ownedCampaign(request: Request) {
  const auth = await requirePremiumUser(request);
  if ("error" in auth) return { error: auth.error };
  const userId = auth.user.id;
  const body = await request.json().catch(() => null);
  const id = typeof body?.id === "string" && /^[a-f0-9]{24}$/.test(body.id) ? body.id : "";
  const campaign = id && (await prisma.campaign.findFirst({ where: { id, userId } }));
  if (!campaign) return { error: Response.json({ error: "Campaign not found." }, { status: 404 }) };
  return { userId, body, campaign };
}

/** Disable or re-enable every link in a campaign without changing the links themselves. */
export async function PATCH(request: Request) {
  const found = await ownedCampaign(request);
  if ("error" in found) return found.error;
  const { userId, body, campaign } = found;
  if (typeof body.disabled !== "boolean") {
    return Response.json({ error: "Say whether the campaign is disabled." }, { status: 400 });
  }
  return Response.json(
    await prisma.campaign.update({
      where: { id: campaign.id, userId },
      data: { disabledAt: body.disabled ? (campaign.disabledAt ?? new Date()) : null },
    }),
  );
}

/**
 * Delete a campaign but keep its links as ordinary short links, so printed QR codes keep
 * working. Partner access to those links is revoked. Links in a disabled campaign stay disabled.
 */
export async function DELETE(request: Request) {
  const found = await ownedCampaign(request);
  if ("error" in found) return found.error;
  const { userId, campaign } = found;
  await prisma.$transaction([
    prisma.analyticsShare.deleteMany({ where: { campaignId: campaign.id, ownerId: userId } }),
    prisma.url.updateMany({
      where: { campaignId: campaign.id, userId },
      data: campaign.disabledAt
        ? { campaignId: null, disabledAt: campaign.disabledAt }
        : { campaignId: null },
    }),
    prisma.campaign.delete({ where: { id: campaign.id, userId } }),
  ]);
  return Response.json({ deleted: true });
}
