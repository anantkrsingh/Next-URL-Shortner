import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePremiumUser } from "@/lib/premiumAuth";
import {
  isLinkUniqueConflict,
  linkPathsUnavailable,
  publicLinkPathIndexReady,
  publicLinkPathKeys,
} from "@/lib/publicLinkPaths";
import {
  ALIAS_RE,
  formatPrefixedUrl,
  generateShortCode,
  normalizePrefix,
  resolveOwnedDomain,
} from "@/lib/prefixUrls";

export async function GET(request: NextRequest) {
  const auth = await requirePremiumUser(request);
  if ("error" in auth) return auth.error;

  const [urls, domains] = await Promise.all([
    prisma.url.findMany({
      where: { userId: auth.user.id, prefix: { not: null } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.domain.findMany({
      where: { userId: auth.user.id },
      select: { id: true, hostname: true },
    }),
  ]);

  const domainMap = new Map(domains.map((d) => [d.id, d.hostname]));
  return NextResponse.json(
    urls.map((u) =>
      formatPrefixedUrl(u, u.domainId ? (domainMap.get(u.domainId) ?? null) : null)
    )
  );
}

export async function POST(request: NextRequest) {
  const auth = await requirePremiumUser(request);
  if ("error" in auth) return auth.error;

  const body = await request.json().catch(() => null);
  const originalUrl =
    typeof body?.originalUrl === "string" ? body.originalUrl.trim() : "";
  const rawPrefix = typeof body?.prefix === "string" ? body.prefix : "";
  const customAlias =
    typeof body?.customAlias === "string" && body.customAlias.trim()
      ? body.customAlias.trim()
      : undefined;
  const domainId =
    typeof body?.domainId === "string" ? body.domainId.trim() : undefined;

  try {
    const parsed = new URL(originalUrl);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return NextResponse.json(
        { error: "URL must start with http:// or https://." },
        { status: 400 }
      );
    }
  } catch {
    return NextResponse.json({ error: "Invalid URL." }, { status: 400 });
  }

  const prefixRes = normalizePrefix(rawPrefix);
  if ("error" in prefixRes) {
    return NextResponse.json({ error: prefixRes.error }, { status: 400 });
  }

  if (customAlias && !ALIAS_RE.test(customAlias)) {
    return NextResponse.json(
      {
        error:
          "Custom alias must be 2-30 characters (letters, numbers, hyphens, or underscores).",
      },
      { status: 400 }
    );
  }

  const domainRes = await resolveOwnedDomain(auth.user.id, domainId);
  if (domainRes && "error" in domainRes) {
    return NextResponse.json({ error: domainRes.error }, { status: 400 });
  }

  if (!(await publicLinkPathIndexReady())) return linkPathsUnavailable();

  const prefix = prefixRes.prefix;
  for (let attempt = 0; attempt < 8; attempt++) {
    const shortCode = generateShortCode(5);
    try {
      const created = await prisma.url.create({
        data: {
          originalUrl,
          prefix,
          shortCode,
          customAlias: customAlias ?? null,
          publicPathKeys: publicLinkPathKeys(prefix, shortCode, customAlias),
          domainId: domainRes?.id ?? null,
          userId: auth.user.id,
        },
      });
      return NextResponse.json(formatPrefixedUrl(created, domainRes?.hostname ?? null), {
        status: 201,
      });
    } catch (error) {
      if (!isLinkUniqueConflict(error)) throw error;
      if (customAlias) {
        const key = publicLinkPathKeys(prefix, customAlias, null)[0];
        const taken = await prisma.url.findFirst({
          where: { publicPathKeys: { has: key } },
          select: { id: true },
        });
        if (taken) {
          return NextResponse.json(
            { error: `Alias "${customAlias}" is already in use under prefix "${prefix}".` },
            { status: 409 },
          );
        }
      }
      // The generated code was taken, so try a different one.
    }
  }
  return NextResponse.json(
    { error: "Could not generate a unique short code. Please try again." },
    { status: 503 },
  );
}
