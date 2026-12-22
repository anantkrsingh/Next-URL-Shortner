import { requirePremiumUser } from "@/lib/premiumAuth";
import { ALIAS_RE, generateShortCode, normalizePrefix, resolveOwnedDomain } from "@/lib/prefixUrls";
import { isReservedLinkSegment } from "@/lib/reservedLinkSegments";
import { findPublicShortLink } from "@/lib/publicShortLinks";

/** Root aliases follow the main shortener's rule (they become the short code). */
const ROOT_ALIAS = /^[a-zA-Z0-9_-]{3,50}$/;
import { prisma } from "@/lib/prisma";
import { channelLimits, destination } from "@/lib/campaigns";
import cache from "@/lib/cache";

export async function POST(request: Request) {
  const auth = await requirePremiumUser(request);
  if ("error" in auth) return auth.error;
  const userId = auth.user.id;
  const body = await request.json().catch(() => null);
  const invalid = (error: string) => Response.json({ error }, { status: 400 });
  const idPattern = /^[a-f0-9]{24}$/;
  if (
    typeof body?.campaignId !== "string" ||
    !idPattern.test(body.campaignId) ||
    typeof body.originalUrl !== "string" ||
    ["channel", "partner", "placement", "domainId", "prefix", "alias", "id"].some(
      (field) => body[field] != null && (typeof body[field] !== "string" || body[field].length > 100),
    )
  ) {
    return invalid("Invalid campaign or link details.");
  }
  const { campaignId, id } = body;
  const campaign = await prisma.campaign.findFirst({ where: { id: campaignId, userId } });
  if (!campaign) return invalid("Campaign not found.");
  const data = {
    campaignId,
    originalUrl: body.originalUrl.trim(),
    channel: body.channel?.trim() || null,
    partner: body.partner?.trim() || null,
    placement: body.placement?.trim() || null,
  };
  try {
    destination(data.originalUrl, campaign.name, data);
  } catch {
    return invalid("Use a valid HTTP or HTTPS destination.");
  }
  // A channel typed on a link becomes one of the campaign's channels for next time.
  const known = campaign.channels ?? [];
  if (
    data.channel &&
    data.channel.length <= channelLimits.length &&
    known.length < channelLimits.count &&
    !known.some((c) => c.toLowerCase() === data.channel!.toLowerCase())
  ) {
    await prisma.campaign.update({ where: { id: campaignId, userId }, data: { channels: [...known, data.channel] } });
  }

  if (id != null) {
    const existing = idPattern.test(id) && (await prisma.url.findFirst({ where: { id, userId } }));
    if (!existing) return invalid("Link not found.");
    if (existing.campaignId && existing.campaignId !== campaignId) {
      await prisma.$transaction([
        prisma.analyticsShare.deleteMany({ where: { urlId: id, ownerId: userId } }),
        prisma.url.update({ where: { id, userId, campaignId: existing.campaignId }, data }),
      ]);
    } else {
      await prisma.url.update({ where: { id, userId }, data });
    }
    await cache.del(existing.originalUrl);
    return Response.json({ id });
  }

  const prefix = body.prefix ? normalizePrefix(body.prefix) : null;
  if (prefix && "error" in prefix) return invalid(prefix.error);
  const domain = await resolveOwnedDomain(userId, body.domainId);
  if (domain && "error" in domain) return invalid(domain.error);

  // Same alias rules as the main shortener: under a prefix the alias must be unique within
  // that prefix; at the root it becomes the short code itself and must not shadow a site route.
  const alias = body.alias?.trim() || null;
  const taken = () =>
    Response.json(
      { error: `The alias "${alias}" is already in use${prefix ? ` under /${prefix.prefix}` : ""}.` },
      { status: 409 },
    );
  if (alias) {
    if (prefix) {
      if (!ALIAS_RE.test(alias)) {
        return invalid("With a prefix, the alias must be 2–30 letters, numbers, hyphens or underscores.");
      }
      const clash = await prisma.url.findFirst({
        where: { prefix: prefix.prefix, OR: [{ customAlias: alias }, { shortCode: alias }] },
        select: { id: true },
      });
      if (clash) return taken();
    } else {
      if (!ROOT_ALIAS.test(alias)) {
        return invalid("The alias must be 3–50 letters, numbers, hyphens or underscores.");
      }
      if (isReservedLinkSegment(alias)) return invalid("That alias is reserved. Try another.");
      if (await findPublicShortLink(alias)) return taken();
    }
  }

  // Each placement needs its own code even when destinations match.
  const shortCode = alias && !prefix ? alias : generateShortCode(10);
  try {
    const created = await prisma.url.create({
      data: {
        ...data,
        userId,
        shortCode,
        customAlias: alias,
        prefix: prefix?.prefix ?? null,
        domainId: domain?.id ?? null,
      },
      select: { id: true },
    });
    return Response.json(created, { status: 201 });
  } catch (error) {
    // The unique shortCode index settles a race for the same root alias.
    if (alias && error && typeof error === "object" && "code" in error && error.code === "P2002") return taken();
    throw error;
  }
}

/** Disable or re-enable a single link. Its destination, labels and history are unchanged. */
export async function PATCH(request: Request) {
  const auth = await requirePremiumUser(request);
  if ("error" in auth) return auth.error;
  const userId = auth.user.id;
  const body = await request.json().catch(() => null);
  const id = typeof body?.id === "string" && /^[a-f0-9]{24}$/.test(body.id) ? body.id : "";
  if (typeof body?.disabled !== "boolean") {
    return Response.json({ error: "Say whether the link is disabled." }, { status: 400 });
  }
  const link = id && (await prisma.url.findFirst({ where: { id, userId }, select: { disabledAt: true } }));
  if (!link) return Response.json({ error: "Link not found." }, { status: 404 });
  await prisma.url.update({
    where: { id, userId },
    data: { disabledAt: body.disabled ? (link.disabledAt ?? new Date()) : null },
  });
  return Response.json({ id, disabled: body.disabled });
}
