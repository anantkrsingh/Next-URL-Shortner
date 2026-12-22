import { getUserFromAuthHeader } from "@/lib/apiKeys";
import { eligibleAt, validEvent } from "@/lib/campaigns";
import { prisma } from "@/lib/prisma";
import { hasPremium } from "@/lib/subscriptions";

export async function POST(request: Request) {
  const user = await getUserFromAuthHeader(request.headers.get("authorization"));
  if (!user) return Response.json({ error: "API key required." }, { status: 401 });
  const userId = user.id;
  if (!(await hasPremium(userId))) {
    return Response.json({ error: "Paid plan required." }, { status: 403 });
  }
  const body = await request.json().catch(() => null);
  if (!validEvent(body)) return Response.json({ error: "Invalid conversion." }, { status: 400 });
  const { attributionId, type, externalEventId } = body;
  const click = await prisma.clickEvent.findFirst({
    where: { attributionId, userId },
    select: { id: true, createdAt: true, registrations: true, enquiries: true },
  });
  if (!click || !(type === "registration" ? click.registrations : click.enquiries)) {
    return Response.json({ error: "No eligible click." }, { status: 404 });
  }
  if (!eligibleAt(click.createdAt, Date.now())) {
    return Response.json({ error: "Attribution expired." }, { status: 410 });
  }
  try {
    await prisma.conversion.create({ data: { userId, externalEventId, type, clickId: click.id } });
    return Response.json({ recorded: true }, { status: 201 });
  } catch (error) {
    if (!error || typeof error !== "object" || !("code" in error) || error.code !== "P2002") throw error;
    const prior = await prisma.conversion.findUnique({
      where: { userId_externalEventId: { userId, externalEventId } },
    });
    if (prior?.clickId === click.id && prior.type === type) return Response.json({ recorded: false });
    return Response.json({ error: "Event ID already used." }, { status: 409 });
  }
}
