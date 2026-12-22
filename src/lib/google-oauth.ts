import { randomBytes, timingSafeEqual } from "node:crypto";
import { OAuth2Client } from "google-auth-library";
import { NextResponse } from "next/server";
import { getAppUrl, getGoogleRedirectUri } from "@/lib/auth";
import { shareId } from "@/lib/sharing";

export const GOOGLE_START_PATH = "/api/auth/google";
export const GOOGLE_CALLBACK_PATH = "/api/auth/google/callback";
export const FLOW_MAX_AGE = 15 * 60;
const RANDOM_VALUE = /^[A-Za-z0-9_-]{43}$/;
const FLOW_COOKIE_PREFIX = "tinyur_google_flow_";

export function googleConfig() {
  const appUrl = new URL(getAppUrl());
  const redirectUri = getGoogleRedirectUri();
  const callback = new URL(redirectUri);
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret ||
      callback.origin !== appUrl.origin ||
      callback.pathname !== GOOGLE_CALLBACK_PATH ||
      callback.search || callback.hash || callback.username || callback.password ||
      !["http:", "https:"].includes(callback.protocol) ||
      (process.env.NODE_ENV === "production" && callback.protocol !== "https:")) {
    throw new Error("Invalid Google OAuth configuration");
  }
  return { appUrl, callback, clientId, clientSecret, redirectUri };
}

export function googleClient(config: ReturnType<typeof googleConfig>) {
  return new OAuth2Client({
    clientId: config.clientId,
    clientSecret: config.clientSecret,
    redirectUri: config.redirectUri,
    transporterOptions: { timeout: 8_000 },
  });
}

export function oauthRedirect(url: URL | string) {
  return NextResponse.redirect(url, {
    status: 303,
    headers: {
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}

export function oauthError(message: string, appUrl: URL | string = getAppUrl(), share = "") {
  const url = new URL("/login", appUrl);
  url.searchParams.set("error", message);
  // Keep a partner invitation so the next sign-in attempt still lands on it.
  if (share) url.searchParams.set("share", share);
  return oauthRedirect(url);
}

export function flowCookieName(state: string | null) {
  return state && RANDOM_VALUE.test(state) ? FLOW_COOKIE_PREFIX + state : null;
}

export function flowCookieOptions(callback: URL) {
  return {
    path: GOOGLE_CALLBACK_PATH,
    httpOnly: true,
    secure: callback.protocol === "https:",
    sameSite: "lax" as const,
    maxAge: FLOW_MAX_AGE,
  };
}

export function randomFlowValue() {
  return randomBytes(32).toString("base64url");
}

/** Cookie value: verifier.nonce, plus .shareId when sign-in started from a partner invitation. */
export function flowCookieValue(verifier: string, nonce: string, share = "") {
  return [verifier, nonce, ...(share ? [share] : [])].join(".");
}

export function parseFlowCookie(value: string | undefined) {
  const [verifier, nonce, invite, extra] = value?.split(".") ?? [];
  if (!verifier || !nonce || extra !== undefined ||
      !RANDOM_VALUE.test(verifier) || !RANDOM_VALUE.test(nonce)) return null;
  const share = invite === undefined ? "" : shareId(invite);
  if (invite !== undefined && !share) return null;
  return { verifier, nonce, share };
}

export function verifyNonce(expected: string, received: unknown) {
  return typeof received === "string" && RANDOM_VALUE.test(received) &&
    timingSafeEqual(Buffer.from(expected), Buffer.from(received));
}
