import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { hasPremium } from "@/lib/subscriptions";
import {
  checkDomain,
  isRootDomain,
  newVerificationToken,
  normalizeHostname,
  serializeDomain,
} from "@/lib/domains";

const RECHECK_MS = 30_000;

// Lists the user's domains. Pending ones get a fresh DNS check (at most every
// 30s) so the client's polling doubles as the background verifier.
export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const domains = await prisma.domain.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });

  const cutoff = Date.now() - RECHECK_MS;
  const fresh = await Promise.all(
    domains.map((d) =>
      !d.verified && (!d.lastCheckedAt || d.lastCheckedAt.getTime() < cutoff) ? checkDomain(d) : d
    )
  );

  return NextResponse.json({ domains: fresh.map(serializeDomain) });
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }
  if (!(await hasPremium(user.id))) {
    return NextResponse.json({ error: "Branded domains need a paid plan." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const hostname = normalizeHostname(typeof body?.hostname === "string" ? body.hostname : "");
  if (!hostname) {
    return NextResponse.json({ error: "Enter a valid domain, like go.yourbrand.com." }, { status: 400 });
  }

  const existing = await prisma.domain.findUnique({ where: { hostname } });
  if (existing) {
    if (existing.userId === user.id) {
      return NextResponse.json({ error: "You've already added this domain." }, { status: 409 });
    }
    if (existing.verified) {
      return NextResponse.json({ error: "This domain is connected to another account." }, { status: 409 });
    }
    // Unverified claim by someone else: only the TXT record proves ownership,
    // so don't let a squatter block the real owner.
    await prisma.domain.delete({ where: { id: existing.id } });
  }

  const domain = await prisma.domain.create({
    data: {
      userId: user.id,
      hostname,
      isRoot: isRootDomain(hostname),
      verificationToken: newVerificationToken(),
    },
  });

  return NextResponse.json({ domain: serializeDomain(domain) }, { status: 201 });
}
