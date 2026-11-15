import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { normalizeHostname } from "@/lib/domains";
import { hasPremium } from "@/lib/subscriptions";

// Asked by the domain server (e.g. a TLS on-demand "ask" hook) before it
// serves or issues a certificate for a host. 200 = allowed, 403 = not.
export async function GET(request: NextRequest) {
  const hostname = normalizeHostname(request.nextUrl.searchParams.get("domain") ?? "");
  const domain = hostname
    ? await prisma.domain.findUnique({ where: { hostname } })
    : null;

  const ok = !!domain && domain.verified && domain.active && (await hasPremium(domain.userId));
  return new Response(null, { status: ok ? 200 : 403 });
}
