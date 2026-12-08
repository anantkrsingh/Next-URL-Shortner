import { ApiError } from "./api";

export const PREMIUM_BASE_URL = (
  process.env.NEXT_PUBLIC_PREMIUM_API_URL || "http://localhost:3001"
).replace(/\/+$/, "");

export async function premiumFetch<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const url = `${PREMIUM_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
  const res = await fetch(url, {
    credentials: "include",
    headers: init?.body
      ? { "Content-Type": "application/json", ...init.headers }
      : init?.headers,
    ...init,
  });

  const isJson = res.headers.get("content-type")?.includes("application/json");
  const data = isJson ? await res.json().catch(() => null) : null;

  if (!res.ok) {
    // 5xx bodies can carry internal details; only show client-error messages.
    const rawMsg = res.status < 500 ? (data?.message ?? data?.error) : null;
    const msg = Array.isArray(rawMsg)
      ? rawMsg.join(", ")
      : typeof rawMsg === "string"
        ? rawMsg
        : "Something went wrong";
    throw new ApiError(msg, res.status);
  }

  return data as T;
}
