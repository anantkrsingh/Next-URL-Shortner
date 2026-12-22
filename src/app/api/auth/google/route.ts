import { NextResponse } from "next/server";
import { getGoogleRedirectUri } from "@/lib/auth";
import { shareId } from "@/lib/sharing";

const STATE_COOKIE = "tinyur_oauth_state";

export async function GET(request: Request) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    return NextResponse.json(
      { error: "Google login is not configured." },
      { status: 500 }
    );
  }

  const share = shareId(new URL(request.url).searchParams.get("share"));
  const state = crypto.randomUUID() + (share ? "." + share : "");
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: getGoogleRedirectUri(),
    response_type: "code",
    scope: "openid email profile",
    state,
    access_type: "online",
    prompt: "select_account",
  });

  const url = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  const response = NextResponse.redirect(url);
  response.cookies.set(STATE_COOKIE, state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 10,
  });
  return response;
}
