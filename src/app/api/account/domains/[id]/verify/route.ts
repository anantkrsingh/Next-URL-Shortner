import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { checkDomain, serializeDomain } from "@/lib/domains";

// Manual "Verify now" — always hits DNS, ignoring the polling throttle.
export async function POST(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const { id } = await params;
  const domain = await prisma.domain.findFirst({ where: { id, userId: user.id } });
  if (!domain) {
    return NextResponse.json({ error: "Domain not found." }, { status: 404 });
  }

  return NextResponse.json({ domain: serializeDomain(await checkDomain(domain)) });
}
