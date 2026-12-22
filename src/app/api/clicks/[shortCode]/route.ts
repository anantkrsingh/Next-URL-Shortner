import { NextRequest, NextResponse } from "next/server";
import { findPublicShortLink } from "@/lib/publicShortLinks";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ shortCode: string }> },
) {
  try {
    const { shortCode } = await params;
    const prefix = request.nextUrl.searchParams.get("prefix") || undefined;
    const url = await findPublicShortLink(shortCode, prefix);

    // Campaign link counts are private to the link owner.
    if (!url || (url.campaignId && (!url.userId || (await getCurrentUser())?.id !== url.userId))) {
      return NextResponse.json({ error: "TinyUR link not found." }, { status: 404 });
    }

    return NextResponse.json({
      shortCode: url.shortCode,
      clicks: url.clicks,
      originalUrl: url.originalUrl,
      createdAt: url.createdAt,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Error looking up short link", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
