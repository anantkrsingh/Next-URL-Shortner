import { NextRequest, NextResponse } from "next/server";
import { prisma } from '@/lib/prisma'
import { generateShortCode, isValidUrl } from '@/lib/utils'
import cache from '../../../lib/cache'
import { getCurrentUser } from '@/lib/auth'
import { getUserFromAuthHeader } from '@/lib/apiKeys'
import { hasPremium } from '@/lib/subscriptions'

export async function POST(request: NextRequest) {
  try {
    const { url, customAlias, domainId } = await request.json()

    if (!url) {
      return NextResponse.json(
        { error: 'URL is required' },
        { status: 400 }
      )
    }

    // An API key (Authorization: Bearer <key>) takes priority over the
    // cookie session — a wrong/unknown key is rejected outright rather than
    // silently falling back to anonymous, per-key so integrations notice a
    // typo'd or revoked key immediately.
    const apiKeyUser = await getUserFromAuthHeader(request.headers.get('authorization'))
    if (apiKeyUser === null) {
      return NextResponse.json({ error: 'Invalid API key.' }, { status: 401 })
    }
    const user = apiKeyUser ?? await getCurrentUser()

    // Optional branded domain: must be the user's own, verified + active,
    // and their plan must still be paid. Short codes are global, so the
    // domain only changes the host of the returned link.
    let base = process.env.NEXT_PUBLIC_APP_URL
    if (domainId) {
      const domain =
        user && typeof domainId === 'string' && /^[a-f\d]{24}$/i.test(domainId)
          ? await prisma.domain.findFirst({ where: { id: domainId, userId: user.id, verified: true, active: true } })
          : null
      if (!domain || !(await hasPremium(user!.id))) {
        return NextResponse.json({ error: "That domain isn't available." }, { status: 400 })
      }
      base = `https://${domain.hostname}`
    }

    // Fast path straight from cache. Skipped for signed-in users so their
    // link always gets attributed to their account via the DB lookups below.
    if (!user) {
      const cachedShortCode = await cache.get(url);
      if (cachedShortCode && !customAlias) {
        console.log("Sending from cache")
        return NextResponse.json(
          { originalUrl: url, shortCode: cachedShortCode, shortUrl: `${base}/${cachedShortCode}` },
          { status: 201 }
        )
      }
    }

    if (!isValidUrl(url)) {
      return NextResponse.json(
        { error: 'Invalid URL format' },
        { status: 400 }
      )
    }

    if (customAlias) {
      const aliasRegex = /^[a-zA-Z0-9_-]+$/
      if (!aliasRegex.test(customAlias)) {
        return NextResponse.json(
          { error: 'Custom alias can only contain letters, numbers, hyphens, and underscores' },
          { status: 400 }
        )
      }

      if (customAlias.length < 3) {
        return NextResponse.json(
          { error: 'Custom alias must be at least 3 characters long' },
          { status: 400 }
        )
      }

      if (customAlias.length > 50) {
        return NextResponse.json(
          { error: 'Custom alias must be 50 characters or less' },
          { status: 400 }
        )
      }

      const existingAlias = await prisma.url.findFirst({
        where: {
          OR: [
            { customAlias: customAlias },
            { shortCode: customAlias }
          ]
        }
      })

      if (existingAlias?.campaignId) {
        return NextResponse.json({ error: 'Custom alias is already taken' }, { status: 400 })
      }
      if (existingAlias && existingAlias.customAlias === customAlias && existingAlias.originalUrl === url) {
        if (user && !existingAlias.userId) {
          await prisma.url.update({
            where: { id: existingAlias.id },
            data: { userId: user.id },
          })
        }
        await cache.set(customAlias, url);
        await cache.set(url, customAlias);
        return NextResponse.json(
          {
            originalUrl: existingAlias.originalUrl,
            shortCode: existingAlias.shortCode,
            shortUrl: `${base}/${existingAlias.shortCode}`
          }
        )
      } else if (existingAlias && existingAlias.customAlias === customAlias && existingAlias.originalUrl !== url) {
        return NextResponse.json(
          { error: 'Custom alias is already taken' },
          { status: 400 }
        )
      }
    }

    let shortCode: string
    if (customAlias) {
      shortCode = customAlias
    } else {
      const existingUrl = await prisma.url.findFirst({
        where: {
          originalUrl: url,
          OR: [{ campaignId: null }, { campaignId: { isSet: false } }],
          ...(user && {
            AND: [
              { OR: [{ userId: user.id }, { userId: null }, { userId: { isSet: false } }] },
              domainId ? { domainId } : { OR: [{ domainId: null }, { domainId: { isSet: false } }] },
              { OR: [{ prefix: null }, { prefix: { isSet: false } }] },
            ],
          }),
          customAlias: null
        }
      })

      if (existingUrl) {
        if (user && !existingUrl.userId) {
          await prisma.url.update({
            where: { id: existingUrl.id },
            data: { userId: user.id },
          })
        }
        await cache.set(existingUrl.shortCode, existingUrl.originalUrl);
        await cache.set(existingUrl.originalUrl, existingUrl.shortCode);
        return NextResponse.json({
          originalUrl: existingUrl.originalUrl,
          shortCode: existingUrl.shortCode,
          shortUrl: `${base}/${existingUrl.shortCode}`
        })
      }

      // Generate random short code
      let isUnique = false
      while (!isUnique) {
        shortCode = generateShortCode()
        const existing = await prisma.url.findUnique({
          where: { shortCode }
        })
        if (!existing) {
          isUnique = true
        }
      }
    }

    const newUrl = await prisma.url.create({
      data: {
        originalUrl: url,
        shortCode: shortCode!,
        customAlias: customAlias || null,
        domainId: domainId || null,
        userId: user?.id ?? null,
      }
    })

    await cache.set(newUrl.shortCode, newUrl.originalUrl);
    await cache.set(newUrl.originalUrl, newUrl.shortCode);
    return NextResponse.json({
      originalUrl: newUrl.originalUrl,
      shortCode: newUrl.shortCode,
      shortUrl: `${base}/${newUrl.shortCode}`
    })

  } catch (error) {
    console.error('Error creating short URL:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
