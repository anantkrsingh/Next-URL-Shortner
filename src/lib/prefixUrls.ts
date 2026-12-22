import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";

const RESERVED_PREFIXES = new Set([
  "api",
  "health",
  "admin",
  "static",
  "_next",
  "favicon.ico",
  "robots.txt",
  "sitemap.xml",
]);

const CODE_ALPHABET =
  "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

export const PREFIX_RE = /^[a-zA-Z0-9_-]{2,20}$/;
export const ALIAS_RE = /^[a-zA-Z0-9_-]{2,30}$/;

export function normalizePrefix(
  raw: string
): { prefix: string } | { error: string } {
  const normalized = raw.trim().toLowerCase();
  if (!PREFIX_RE.test(normalized)) {
    return {
      error:
        "Prefix must be 2-20 characters (letters, numbers, hyphens, or underscores).",
    };
  }
  if (RESERVED_PREFIXES.has(normalized)) {
    return { error: `Prefix "${normalized}" is reserved.` };
  }
  return { prefix: normalized };
}

export function generateShortCode(length = 5): string {
  const bytes = randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return out;
}

export async function resolveOwnedDomain(
  userId: string,
  domainId?: string | null
): Promise<{ id: string; hostname: string } | null | { error: string }> {
  if (!domainId) return null;
  if (!/^[a-f\d]{24}$/i.test(domainId)) {
    return { error: "That domain isn't available." };
  }
  const domain = await prisma.domain.findFirst({
    where: { id: domainId, userId, verified: true, active: true },
    select: { id: true, hostname: true },
  });
  if (!domain) {
    return { error: "That domain isn't available." };
  }
  return domain;
}

export function shortPath(u: {prefix:string|null;customAlias:string|null;shortCode:string}) {
  const code = u.customAlias || u.shortCode;
  return u.prefix ? `/${u.prefix}/${code}` : `/${code}`;
}

export function formatPrefixedUrl(
  u: {
    id: string;
    originalUrl: string;
    prefix: string | null;
    shortCode: string;
    customAlias: string | null;
    domainId: string | null;
    clicks: number;
    createdAt: Date;
    updatedAt: Date;
  },
  domainHostname: string | null = null
) {
  return {
    id: u.id,
    prefix: u.prefix,
    shortCode: u.shortCode,
    customAlias: u.customAlias,
    domainId: u.domainId,
    domainHostname,
    path: shortPath(u),
    originalUrl: u.originalUrl,
    clicks: u.clicks,
    createdAt: u.createdAt,
    updatedAt: u.updatedAt,
  };
}
