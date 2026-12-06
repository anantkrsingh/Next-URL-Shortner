import { headers } from "next/headers";

const PREMIUM_URL = (
  process.env.NEXT_PUBLIC_PREMIUM_API_URL || "http://localhost:3001"
).replace(/\/+$/, "");

const FORWARDED_HEADERS = [
  "user-agent",
  "referer",
  "x-forwarded-for",
  "cf-connecting-ip",
  "cf-ipcountry",
  "x-vercel-ip-country",
  "x-vercel-ip-country-region",
  "x-vercel-ip-city",
  "x-country-code",
];

export async function resolveRedirectViaPremium(
  path: string
): Promise<{ status: number; location: string | null } | null> {
  try {
    const reqHeaders = await headers();
    const forward: Record<string, string> = {};
    for (const name of FORWARDED_HEADERS) {
      const val = reqHeaders.get(name);
      if (val) forward[name] = val;
    }

    const res = await fetch(`${PREMIUM_URL}${path}`, {
      method: "GET",
      redirect: "manual",
      cache: "no-store",
      headers: forward,
    });

    if (res.status >= 300 && res.status < 400) {
      return { status: res.status, location: res.headers.get("location") };
    }
    return { status: res.status, location: null };
  } catch {
    return null;
  }
}
