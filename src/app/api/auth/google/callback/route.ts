import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  createSessionToken,
  EMAIL_REGEX,
  SESSION_COOKIE,
  sessionCookieOptions,
} from "@/lib/auth";
import {
  flowCookieName,
  flowCookieOptions,
  googleClient,
  googleConfig,
  oauthError,
  oauthRedirect,
  parseFlowCookie,
  verifyNonce,
} from "@/lib/google-oauth";
import { sharePath } from "@/lib/sharing";

export const runtime = "nodejs";

const RESTART = "This Google sign-in attempt expired or didn’t match this browser. Select Continue with Google to try again.";
const FAILED = "Google sign-in couldn’t finish. Please try again.";
const SIGN_IN_WITH_PASSWORD = "This email already has a TinyUR account. Sign in with your TinyUR password or the Google account you originally used.";

export async function GET(request: NextRequest) {
  let config: ReturnType<typeof googleConfig>;
  try {
    config = googleConfig();
  } catch {
    console.error("Google OAuth: invalid callback configuration");
    return oauthError("Google sign-in is temporarily unavailable. Please try again later.");
  }

  const params = request.nextUrl.searchParams;
  const cookieName = flowCookieName(params.get("state"));
  const flow = cookieName ? parseFlowCookie(request.cookies.get(cookieName)?.value) : null;
  const finish = (response: NextResponse) => {
    if (cookieName && flow) {
      response.cookies.set(cookieName, "", { ...flowCookieOptions(config.callback), maxAge: 0 });
    }
    return response;
  };
  const fail = (message: string) => finish(oauthError(message, config.appUrl, flow?.share));
  const code = params.get("code");

  if (!flow) {
    console.warn("Google OAuth: missing or expired browser state");
    return fail(RESTART);
  }
  if (params.has("error")) {
    const declined = params.get("error") === "access_denied";
    console.warn(declined ? "Google OAuth: access declined" : "Google OAuth: provider error");
    return fail(declined ? "Google sign-in was cancelled. You can try again." : FAILED);
  }
  if (!code) return fail(RESTART);

  let stage = "token_exchange";
  try {
    const client = googleClient(config);
    const { tokens } = await client.getToken({ code, codeVerifier: flow.verifier });
    if (!tokens.id_token) return fail(FAILED);

    stage = "id_token_validation";
    const ticket = await client.verifyIdToken({ idToken: tokens.id_token, audience: config.clientId });
    const profile = ticket.getPayload();
    if (!profile?.sub || !verifyNonce(flow.nonce, profile.nonce)) return fail(RESTART);

    const email = profile.email?.trim().toLowerCase();
    if (profile.email_verified !== true || !email || email.length > 254 || !EMAIL_REGEX.test(email)) {
      return fail("Use a Google account with a verified email address.");
    }

    stage = "account_lookup";
    const select = { id: true, name: true, email: true } as const;
    // googleId uniqueness comes from the partial index in prisma/google-id-index.mjs.
    let user = await prisma.user.findFirst({ where: { googleId: profile.sub }, select });
    if (!user) {
      // Password signups do not verify email ownership. Do not silently
      // attach a Google identity to an unrelated or unverified account.
      if (await prisma.user.findUnique({ where: { email }, select: { id: true } })) {
        return fail(SIGN_IN_WITH_PASSWORD);
      }

      try {
        user = await prisma.user.create({
          data: {
            name: (profile.name?.trim() || email.split("@")[0]).slice(0, 120),
            email,
            googleId: profile.sub,
            image: profile.picture ?? null,
          },
          select,
        });
      } catch (error) {
        if ((error as { code?: string } | null)?.code !== "P2002") throw error;
        // Another callback may have completed signup concurrently.
        user = await prisma.user.findFirst({ where: { googleId: profile.sub }, select });
        if (!user) return fail(SIGN_IN_WITH_PASSWORD);
      }
    }

    stage = "session_creation";
    // Google verified this address, so shared analytics can trust it.
    const token = await createSessionToken(user, user.email === email);
    const response = oauthRedirect(new URL(flow.share ? sharePath(flow.share) : "/", config.appUrl));
    response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
    return finish(response);
  } catch {
    // SDK errors can carry request bodies, client credentials, or tokens.
    console.error("Google OAuth callback failed:", stage);
    return fail(FAILED);
  }
}
