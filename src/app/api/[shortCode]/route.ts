import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { registerRedirectClick } from "@/lib/registerRedirectClick";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ shortCode: string }> }
) {
  try {
    const { shortCode } = await params

    const url = await prisma.url.findUnique({
      where: { shortCode }
    })

    if (!url) {
      return NextResponse.json(
        { error: 'Short URL not found' },
        { status: 404 }
      )
    }

    await registerRedirectClick(url, request.headers);

    return NextResponse.redirect(url.originalUrl)

  } catch (error) {
    console.error('Error redirecting:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
