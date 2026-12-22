import { requirePremiumUser } from "@/lib/premiumAuth";
import { getAppUrl } from "@/lib/auth";
import { shortPath } from "@/lib/prefixUrls";
import { prisma } from "@/lib/prisma";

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
    return { id, campaignId, shortUrl, originalUrl, channel, partner, placement, disabled: !!url.disabledAt };
  });
  return Response.json({
    campaigns,
    links,
    domains: domains.filter((d) => d.active && d.verified),
    hasKey: !!key,
  });
}

export async function POST(request: Request) {
  const auth = await requirePremiumUser(request);
  if ("error" in auth) return auth.error;
  const userId = auth.user.id;
  const body = await request.json().catch(() => null);
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (
    !name ||
    name.length > 100 ||
    typeof body.registrations !== "boolean" ||
    typeof body.enquiries !== "boolean"
  ) {
    return Response.json({ error: "Provide a campaign name and tracking settings." }, { status: 400 });
  }
  const { registrations, enquiries, id } = body;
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
      await prisma.campaign.update({ where: { id, userId }, data: { registrations, enquiries } }),
    );
  }
  return Response.json(
    await prisma.campaign.create({ data: { userId, name, registrations, enquiries } }),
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
