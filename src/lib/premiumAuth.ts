import { NextResponse } from "next/server";
import { getCurrentUser, type SessionUser } from "@/lib/auth";
import { getUserFromAuthHeader } from "@/lib/apiKeys";
import { hasPremium } from "@/lib/subscriptions";

export async function requirePremiumUser(
  request: Request
): Promise<{ user: SessionUser } | { error: NextResponse }> {
  const authHeader = request.headers.get("authorization");
  const headerUser = await getUserFromAuthHeader(authHeader);

  if (headerUser === null) {
    return {
      error: NextResponse.json({ error: "Invalid API key." }, { status: 401 }),
    };
  }

  const user = headerUser ?? (await getCurrentUser());
  if (!user) {
    return {
      error: NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      ),
    };
  }

  if (!(await hasPremium(user.id))) {
    return {
      error: NextResponse.json(
        { error: "An active paid subscription is required for this feature." },
        { status: 403 }
      ),
    };
  }

  return { user };
}
