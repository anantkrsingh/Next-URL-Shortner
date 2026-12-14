import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePremiumUser } from "@/lib/premiumAuth";
import { isReservedLinkSegment } from "@/lib/reservedLinkSegments";
import {
  isLinkUniqueConflict,
  linkPathsUnavailable,
  publicLinkPathIndexReady,
  publicLinkPathKeys,
} from "@/lib/publicLinkPaths";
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

  const nextDomainId =
    body?.domainId !== undefined
      ? (typeof body.domainId === "string" && body.domainId.trim()) || null
      : existing.domainId;
  const domainRes = await resolveOwnedDomain(auth.user.id, nextDomainId);
  if (domainRes && "error" in domainRes) {
    return NextResponse.json({ error: domainRes.error }, { status: 400 });
  }

  const pathChanged = nextPrefix !== existing.prefix || nextAlias !== existing.customAlias;
  if (pathChanged && !(await publicLinkPathIndexReady())) return linkPathsUnavailable();

  try {
    const updated = await prisma.url.update({
      where: {
        id: existing.id,
        userId: auth.user.id,
        // Don't silently replace a concurrent rename or move. Prisma returns
        // null for both missing legacy fields and explicit MongoDB nulls.
        ...(pathChanged && {
          AND: [
            existing.prefix === null
              ? { OR: [{ prefix: null }, { prefix: { isSet: false } }] }
              : { prefix: existing.prefix },
            existing.customAlias === null
              ? { OR: [{ customAlias: null }, { customAlias: { isSet: false } }] }
              : { customAlias: existing.customAlias },
          ],
        }),
      },
      data: {
        ...(typeof body?.originalUrl === "string" && { originalUrl: nextOriginalUrl }),
        ...(body?.domainId !== undefined && { domainId: domainRes?.id ?? null }),
        ...(pathChanged && {
          prefix: nextPrefix,
          customAlias: nextAlias,
          publicPathKeys: publicLinkPathKeys(nextPrefix, existing.shortCode, nextAlias),
        }),
      },
    });
    return NextResponse.json(formatPrefixedUrl(updated, domainRes?.hostname ?? null));
  } catch (error) {
    if (isLinkUniqueConflict(error)) {
      return NextResponse.json(
        { error: "That link path is already in use. Choose a different prefix or alias." },
        { status: 409 },
      );
    }
    if (error && typeof error === "object" && "code" in error && error.code === "P2025") {
      return NextResponse.json(
        { error: "This link was changed or removed. Refresh and try again." },
        { status: 409 },
      );
    }
    throw error;
  }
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
