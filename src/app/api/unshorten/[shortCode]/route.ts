import { NextRequest, NextResponse } from "next/server";
import { findPublicShortLink } from "@/lib/publicShortLinks";
import { isLinkDisabled } from "@/lib/campaigns";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ shortCode: string }> },
) {
  try {
    const { shortCode } = await params;
    const prefix = request.nextUrl.searchParams.get("prefix") || undefined;
    const url = await findPublicShortLink(shortCode, prefix);

    if (!url) {
      return NextResponse.json({ error: "TinyUR link not found." }, { status: 404 });
    }
    if (isLinkDisabled(url)) {
      return NextResponse.json({ error: "This link has been disabled by its owner." }, { status: 410 });
    }

    return NextResponse.json({
      shortCode: url.shortCode,
      originalUrl: url.originalUrl,
      createdAt: url.createdAt,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Error looking up short link", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
