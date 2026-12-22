import { NextRequest, NextResponse } from "next/server";
import { prisma } from '@/lib/prisma'
import { isLinkDisabled } from '@/lib/campaigns'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ shortCode: string }> }
) {
  try {
    const { shortCode } = await params

    const url = await prisma.url.findUnique({
      where: { shortCode },
      select: {
        originalUrl: true,
        shortCode: true,
        createdAt: true,
        userId: true,
        disabledAt: true,
        campaign: { select: { userId: true, disabledAt: true } },
      }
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

    return NextResponse.json({
      shortCode: url.shortCode,
      originalUrl: url.originalUrl,
      createdAt: url.createdAt,
    })

  } catch (error) {
    console.error('Error fetching original URL:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}




