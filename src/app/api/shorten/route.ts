import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getUserFromAuthHeader } from "@/lib/apiKeys";
import { hasPremium } from "@/lib/subscriptions";
import { generateShortCode, resolveOwnedDomain } from "@/lib/prefixUrls";
import { isReservedLinkSegment } from "@/lib/reservedLinkSegments";
import { findPublicShortLink } from "@/lib/publicShortLinks";

const CUSTOM_ALIAS = /^[a-zA-Z0-9_-]{3,50}$/;
const MAX_CODE_ATTEMPTS = 8;

function aliasTaken() {
  return NextResponse.json({ error: "Custom alias is already taken" }, { status: 409 });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const originalUrl = typeof body?.url === "string" ? body.url.trim() : "";
    if (!originalUrl) {
      return NextResponse.json({ error: "URL is required" }, { status: 400 });
    }

    const apiKeyUser = await getUserFromAuthHeader(request.headers.get("authorization"));
    if (apiKeyUser === null) {
      return NextResponse.json({ error: "Invalid API key." }, { status: 401 });
    }
    const user = apiKeyUser ?? (await getCurrentUser());

    try {
      const { protocol } = new URL(originalUrl);
      if (!["https:", "http:"].includes(protocol) || !/^https?:\/\//i.test(originalUrl)) {
        throw new Error();
      }
    } catch {
      return NextResponse.json({
        error: "Enter a valid URL starting with http:// or https://.",
      }, { status: 400 });
    }

    if (body.customAlias != null && typeof body.customAlias !== "string") {
      return NextResponse.json({ error: "Invalid custom alias" }, { status: 400 });
    }
    const customAlias = body.customAlias?.trim() || null;
    if (customAlias && isReservedLinkSegment(customAlias)) {
      return NextResponse.json({ error: "This alias is reserved" }, { status: 400 });
    }
    if (customAlias && !CUSTOM_ALIAS.test(customAlias)) {
      return NextResponse.json({
        error: "Custom alias must be 3-50 characters (letters, numbers, hyphens, or underscores).",
      }, { status: 400 });
    }

    let base = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin;
    let domainId: string | null = null;
    if (body.domainId) {
      const domain = user && typeof body.domainId === "string" && await hasPremium(user.id)
        ? await resolveOwnedDomain(user.id, body.domainId)
        : null;
      if (!domain || "error" in domain) {
        return NextResponse.json({ error: "That domain isn't available." }, { status: 400 });
      }
      base = `https://${domain.hostname}`;
      domainId = domain.id;
    }

    // New requests get independent links and click totals, not someone else's
    // code. The unique database constraint settles concurrent code collisions.
    for (let attempt = 0; attempt < (customAlias ? 1 : MAX_CODE_ATTEMPTS); attempt++) {
      const shortCode = customAlias ?? generateShortCode(6);
      if (isReservedLinkSegment(shortCode)) continue;

      // Protect legacy aliases whose visible code differs from their stored shortCode.
      if (await findPublicShortLink(shortCode)) {
        if (customAlias) return aliasTaken();
        continue;
      }

      try {
        const newUrl = await prisma.url.create({
          data: {
            originalUrl,
            shortCode,
            customAlias,
            domainId,
            userId: user?.id ?? null,
          },
        });
        return NextResponse.json({
          originalUrl: newUrl.originalUrl,
          shortCode: newUrl.shortCode,
          shortUrl: `${base.replace(/\/+$/, "")}/${newUrl.shortCode}`,
        }, { status: 201 });
      } catch (error) {
        if (!(error && typeof error === "object" && "code" in error && error.code === "P2002")) {
          throw error;
        }
        if (customAlias) return aliasTaken();
      }
    }

    return NextResponse.json({
      error: "Could not generate a unique short code. Please try again.",
    }, { status: 503 });
  } catch (error) {
    console.error("Error creating short URL:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
