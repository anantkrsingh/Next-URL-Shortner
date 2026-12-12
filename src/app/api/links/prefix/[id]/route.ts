import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePremiumUser } from "@/lib/premiumAuth";
import { isReservedLinkSegment } from "@/lib/reservedLinkSegments";
import {
  ALIAS_RE,
  formatPrefixedUrl,
  normalizePrefix,
  resolveOwnedDomain,
} from "@/lib/prefixUrls";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requirePremiumUser(request);
  if ("error" in auth) return auth.error;

  const { id } = await params;
  if (!/^[a-f\d]{24}$/i.test(id)) {
    return NextResponse.json({ error: "Link not found." }, { status: 404 });
  }

  const existing = await prisma.url.findFirst({
    where: { id, userId: auth.user.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Link not found." }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  let nextOriginalUrl = existing.originalUrl;
  if (typeof body?.originalUrl === "string") {
    try {
      const parsed = new URL(body.originalUrl.trim());
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        return NextResponse.json(
          { error: "URL must start with http:// or https://." },
          { status: 400 }
        );
      }
      nextOriginalUrl = body.originalUrl.trim();
    } catch {
      return NextResponse.json({ error: "Invalid URL." }, { status: 400 });
    }
  }

  let nextPrefix: string | null = existing.prefix;
  if (body?.prefix !== undefined) {
    if (typeof body.prefix === "string" && body.prefix.trim()) {
      const prefixRes = normalizePrefix(body.prefix);
      if ("error" in prefixRes) {
        return NextResponse.json({ error: prefixRes.error }, { status: 400 });
      }
      nextPrefix = prefixRes.prefix;
    } else {
      nextPrefix = null;
    }
  }

  let nextAlias = existing.customAlias;
  if (body?.customAlias !== undefined) {
    if (typeof body.customAlias === "string" && body.customAlias.trim()) {
      if (!ALIAS_RE.test(body.customAlias.trim())) {
        return NextResponse.json(
          { error: "Invalid custom alias." },
          { status: 400 }
        );
      }
      nextAlias = body.customAlias.trim();
    } else {
      nextAlias = null;
    }
  }

  if (
    nextPrefix === null &&
    (existing.prefix !== null || nextAlias !== existing.customAlias) &&
    isReservedLinkSegment(nextAlias || existing.shortCode)
  ) {
    return NextResponse.json({ error: "This alias is reserved" }, { status: 400 });
  }

  if (nextAlias && (typeof body?.prefix === "string" || body?.customAlias !== undefined)) {
    const collision = await prisma.url.findFirst({
      where: {
        id: { not: existing.id },
        prefix: nextPrefix,
        OR: [{ customAlias: nextAlias }, { shortCode: nextAlias }],
      },
      select: { id: true },
    });
    if (collision) {
      return NextResponse.json(
        { error: `Alias "${nextAlias}" is already in use under prefix "${nextPrefix}".` },
        { status: 409 }
      );
    }
  }

  const nextDomainId =
    body?.domainId !== undefined
      ? (typeof body.domainId === "string" && body.domainId.trim()) || null
      : existing.domainId;
  const domainRes = await resolveOwnedDomain(auth.user.id, nextDomainId);
  if (domainRes && "error" in domainRes) {
    return NextResponse.json({ error: domainRes.error }, { status: 400 });
  }

  const updated = await prisma.url.update({
    where: { id: existing.id },
    data: {
      originalUrl: nextOriginalUrl,
      prefix: nextPrefix,
      customAlias: nextAlias,
      domainId: domainRes?.id ?? null,
    },
  });

  return NextResponse.json(formatPrefixedUrl(updated, domainRes?.hostname ?? null));
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requirePremiumUser(request);
  if ("error" in auth) return auth.error;

  const { id } = await params;
  if (!/^[a-f\d]{24}$/i.test(id)) {
    return NextResponse.json({ error: "Link not found." }, { status: 404 });
  }

  const existing = await prisma.url.findFirst({
    where: { id, userId: auth.user.id },
  });
  if (!existing) {
    return NextResponse.json({ error: "Link not found." }, { status: 404 });
  }

  await prisma.url.delete({ where: { id: existing.id } });
  return NextResponse.json({ deleted: true, id: existing.id });
}
