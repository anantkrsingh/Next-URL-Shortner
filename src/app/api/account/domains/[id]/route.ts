import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const { id } = await params;
  const { count } = await prisma.domain.deleteMany({ where: { id, userId: user.id } });
  if (!count) {
    return NextResponse.json({ error: "Domain not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
