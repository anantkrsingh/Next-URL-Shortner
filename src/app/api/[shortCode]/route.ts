import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isLinkDisabled } from "@/lib/campaigns";
import { registerRedirectClick } from "@/lib/registerRedirectClick";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ shortCode: string }> }
) {
  try {
    const { shortCode } = await params

    const url = await prisma.url.findUnique({
      where: { shortCode },
      include: { campaign: true },
    })

    if (!url) {
      return NextResponse.json(
        { error: 'Short URL not found' },
        { status: 404 }
      )
    }
    if (isLinkDisabled(url)) {
      return NextResponse.json({ error: 'This link has been disabled by its owner' }, { status: 410 })
    }

    return NextResponse.redirect(await registerRedirectClick(url, request.headers), {
      headers: { "Cache-Control": "private, no-store" },
    })

  } catch (error) {
    console.error('Error redirecting:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
