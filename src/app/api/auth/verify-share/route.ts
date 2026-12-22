import { createHash, randomInt } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createSessionToken, getCurrentUser, SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendShareMail } from "@/lib/shareMail";

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Sign in first." }, { status: 401 });
  const { id, email } = user;
  const body = await request.json().catch(() => null);
  const hash = (code: string) =>
    createHash("sha256")
      .update(request.cookies.get(SESSION_COOKIE)!.value + ":" + code)
      .digest("hex");
  if (body?.action === "send") {
    const code = randomInt(10000000, 100000000).toString();
    const shareCodeHash = hash(code);
    const issued = await prisma.user.updateMany({
      where: {
        id,
        email,
        OR: [
          { shareCodeUntil: { isSet: false } },
          { shareCodeUntil: null },
          { shareCodeUntil: { lte: new Date(Date.now() + 9 * 60000) } },
        ],
      },
      data: { shareCodeHash, shareAttempts: 0, shareCodeUntil: new Date(Date.now() + 10 * 60000) },
    });
    if (!issued.count)
      return Response.json(
        { error: "Wait one minute before requesting another code." },
        { status: 429 },
      );
    try {
      await sendShareMail(
        email,
        "Verify your TinyUR email",
        "Your TinyUR verification code is " +
          code +
          ". It expires in 10 minutes. Do not share this code.",
      );
      return Response.json({ sent: true });
    } catch {
      await prisma.user.updateMany({
        where: { id, shareCodeHash },
        data: { shareCodeHash: null, shareCodeUntil: null },
      });
      return Response.json(
        { error: "Unable to send verification email. Please try again later." },
        { status: 503 },
      );
    }
  }

  if (typeof body?.code !== "string" || !/^\d{8}$/.test(body.code)) {
    return Response.json({ error: "Enter the eight-digit code." }, { status: 400 });
  }
  const active = { id, email, shareCodeUntil: { gt: new Date() }, shareAttempts: { lt: 5 } };
  const result = await prisma.user.updateMany({
    where: { ...active, shareCodeHash: hash(body.code) },
    data: { shareCodeHash: null, shareCodeUntil: null },
  });
  if (!result.count) {
    await prisma.user.updateMany({ where: active, data: { shareAttempts: { increment: 1 } } });
    return Response.json(
      { error: "Invalid or expired code. Request a new one if needed." },
      { status: 400 },
    );
  }
  const response = NextResponse.json({ verified: true });
  response.cookies.set(SESSION_COOKIE, await createSessionToken(user, true), sessionCookieOptions());
  return response;
}
