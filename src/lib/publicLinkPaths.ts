import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// The prefixed and root lookups both try the internal short code first and
// then the custom alias. Reserve both spellings, even when only one is shown.
export function publicLinkPathKeys(
  prefix: string | null | undefined,
  shortCode: string,
  customAlias: string | null | undefined,
) {
  const scope = prefix?.trim().toLowerCase();
  const base = scope ? `/${scope}/` : "/";
  return [...new Set([base + shortCode, base + (customAlias || shortCode)])];
}

const INDEX_NAME = "urls_public_path_keys_unique";
let validUntil = 0;
let checking: Promise<boolean> | undefined;

export async function publicLinkPathIndexReady() {
  if (Date.now() < validUntil) return true;
  if (checking) return checking;

  checking = (async () => {
    try {
      const result = await prisma.$runCommandRaw({ listIndexes: "urls" });
      const indexes = (result.cursor as { firstBatch?: unknown[] } | undefined)?.firstBatch ?? [];
      const ready = indexes.some((raw) => {
        const index = raw as {
          name?: string; unique?: boolean; sparse?: boolean;
          partialFilterExpression?: unknown; collation?: { locale?: string };
          key?: { publicPathKeys?: number };
        };
        return index?.name === INDEX_NAME && index.unique === true &&
          index.key?.publicPathKeys === 1 && Object.keys(index.key).length === 1 &&
          index.sparse !== true && !index.partialFilterExpression &&
          (!index.collation || index.collation.locale === "simple");
      });
      if (ready) validUntil = Date.now() + 30_000;
      return ready;
    } catch {
      return false;
    }
  })().finally(() => { checking = undefined; });
  return checking;
}

export function linkPathsUnavailable() {
  return NextResponse.json(
    { error: "Saving links is temporarily unavailable. Please try again shortly." },
    { status: 503, headers: { "Retry-After": "60" } },
  );
}

export function isLinkUniqueConflict(error: unknown) {
  return !!error && typeof error === "object" && "code" in error && error.code === "P2002";
}
