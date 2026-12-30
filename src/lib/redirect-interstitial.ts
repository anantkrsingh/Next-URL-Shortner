export const REDIRECT_DELAY_SECONDS = 3;

// Shared links are also consumed by API clients, webhooks, and link previews.
// Only actual browser document navigations should receive the HTML ad page.
export function shouldShowRedirectInterstitial(headers: Headers, url: string): boolean {
  if (process.env.TINYUR_REDIRECT_ADS_ENABLED === "false") return false;

  try {
    if (!["http:", "https:"].includes(new URL(url).protocol)) return false;
  } catch {
    return false;
  }

  if (headers.get("rsc") === "1" || headers.has("next-router-prefetch")) return false;
  const userAgent = headers.get("user-agent") ?? "";
  if (/bot|crawl|spider|slurp|preview|facebookexternalhit|curl|wget|python-requests|postman/i.test(userAgent)) return false;

  const mode = headers.get("sec-fetch-mode");
  const destination = headers.get("sec-fetch-dest");
  if (mode !== null || destination !== null) {
    return mode === "navigate" && destination === "document";
  }

  // Older browsers may omit Fetch Metadata headers; distinguish their HTML
  // navigation from HTTP clients that accept arbitrary response formats.
  return /text\/html/i.test(headers.get("accept") ?? "") &&
    /Mozilla\//i.test(userAgent);
}
