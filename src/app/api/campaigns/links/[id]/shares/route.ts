import { EMAIL_REGEX, getAppUrl, getCurrentUser, normalizeEmail } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPremium } from "@/lib/subscriptions";
import { allowedMetrics } from "@/lib/shareAccess";
import { sendShareMail } from "@/lib/shareMail";
import { shareId, sharePath, type Metric } from "@/lib/sharing";

function reply(data: object, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
}

async function manage(request: Request, context: { params: Promise<{ id: string }> }) {
  const owner = await getCurrentUser();
  if (!owner) return reply({ error: "Sign in first." }, 401);
  const { id: urlId } = await context.params;
  const ownerId = owner.id;
  const url =
    /^[a-f0-9]{24}$/.test(urlId) &&
    (await prisma.url.findFirst({
      where: { id: urlId, userId: ownerId },
      select: { campaign: true },
    }));
  if (!url || !url.campaign || url.campaign.userId !== ownerId)
    return reply({ error: "Campaign link not found." }, 404);
  const scope = { ownerId, urlId, campaignId: url.campaign.id };
  const missing = () => reply({ error: "Invitation not found." }, 404);
  const body = request.method === "GET" ? null : await request.json().catch(() => null);
  const id = shareId(body?.id);
  if (request.method === "DELETE") {
    if (!id) return missing();
    const removed = await prisma.analyticsShare.deleteMany({ where: { ...scope, id } });
    return removed.count ? reply({ revoked: true }) : missing();
  }
  if (!(await hasPremium(ownerId))) return reply({ error: "Active paid plan required." }, 403);
  const key = await prisma.apiKey.findUnique({ where: { userId: ownerId }, select: { id: true } });
  const available = allowedMetrics(url.campaign, !!key);
  if (request.method === "GET") {
    const shares = await prisma.analyticsShare.findMany({
      where: { ...scope, delivered: true },
      orderBy: { email: "asc" },
      select: { id: true, email: true, metrics: true, expiresAt: true },
    });
    return reply({
      available,
      localDelivery: process.env.TINYUR_MAIL_MODE === "local",
      shares: shares.map((s) => ({
        ...s,
        expired: !!s.expiresAt && s.expiresAt.getTime() <= Date.now(),
      })),
    });
  }
  const selected = body?.metrics ?? (request.method === "POST" ? ["clicks"] : []);
  if (
    !Array.isArray(selected) ||
    !selected.length ||
    selected.some((m: Metric) => !available.includes(m))
  ) {
    return reply({ error: "Choose at least one available metric." }, 400);
  }
  const expiresAt = body?.expiresAt == null ? null : new Date(body.expiresAt);
  if (expiresAt && (typeof body.expiresAt !== "string" || !(expiresAt.getTime() > Date.now()))) {
    return reply({ error: "Choose a future expiration or leave it blank." }, 400);
  }
  const data = { metrics: Array.from(new Set<string>(selected)), expiresAt };
  if (request.method === "PATCH") {
    if (!id) return missing();
    const updated = await prisma.analyticsShare.updateMany({
      where: { ...scope, id, delivered: true },
      data,
    });
    return updated.count ? reply({ updated: true }) : missing();
  }
  const email = normalizeEmail(body?.email);
  if (
    !EMAIL_REGEX.test(email) ||
    body.email.trim().length > 254 ||
    /[,;<>]/.test(email) ||
    email === owner.email
  ) {
    return reply({ error: "Enter one partner email address." }, 400);
  }
  const grant = await prisma.analyticsShare
    .create({ data: { ...scope, ...data, email } })
    .catch((error) => {
      if (error.code === "P2002") return null;
      throw error;
    });
  if (!grant) return reply({ error: "Already invited. Edit this partner’s access below." }, 409);
  try {
    await sendShareMail(
      email,
      "Analytics shared with you on TinyUR",
      "Sign in or create a TinyUR account using this email address to view shared link analytics.\n\n" +
        getAppUrl() +
        sharePath(grant.id),
    );
  } catch {
    await prisma.analyticsShare.deleteMany({ where: { ...scope, id: grant.id, delivered: false } });
    return reply(
      { error: "Invitation could not be delivered. Check email configuration and try again." },
      503,
    );
  }
  const activated = await prisma.analyticsShare.updateMany({
    where: { ...scope, id: grant.id },
    data: { delivered: true },
  });
  return activated.count ? reply({ id: grant.id }, 201) : missing();
}

export { manage as GET, manage as POST, manage as PATCH, manage as DELETE };
