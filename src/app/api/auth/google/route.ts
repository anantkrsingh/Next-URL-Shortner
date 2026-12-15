import { createHash } from "node:crypto";
import { CodeChallengeMethod } from "google-auth-library";
import { NextRequest } from "next/server";
import {
  flowCookieName,
  flowCookieOptions,
  GOOGLE_START_PATH,
  googleClient,
  googleConfig,
  oauthError,
  oauthRedirect,
  randomFlowValue,
} from "@/lib/google-oauth";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const config = googleConfig();

    // Set the cookie on the same host Google will send the browser back to.
    // The target comes from configuration, never from a forwarded header.
    const canonicalHost = config.callback.host;
    const secondaryHost = canonicalHost.startsWith("www.")
      ? canonicalHost.slice(4)
      : `www.${canonicalHost}`;
    const host = request.headers.get("host")?.toLowerCase() ?? request.nextUrl.host;
    const publicHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim().toLowerCase();
    if (host === secondaryHost || (host !== canonicalHost && publicHost === secondaryHost)) {
      return oauthRedirect(new URL(GOOGLE_START_PATH, config.callback));
    }

    const state = randomFlowValue();
    const nonce = randomFlowValue();
    const verifier = randomFlowValue();
    const challenge = createHash("sha256").update(verifier).digest("base64url");
    const url = googleClient(config).generateAuthUrl({
      scope: ["openid", "email", "profile"],
      state,
      nonce,
      code_challenge: challenge,
      code_challenge_method: CodeChallengeMethod.S256,
      access_type: "online",
      prompt: "select_account",
    });

    const response = oauthRedirect(url);
    response.cookies.set(flowCookieName(state)!, `${verifier}.${nonce}`, flowCookieOptions(config.callback));
    return response;
  } catch {
    console.error("Google OAuth: start failed");
    return oauthError("Google sign-in is temporarily unavailable. Please try again later.");
  }
}
