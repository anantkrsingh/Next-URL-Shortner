export type ShortLinkLookup = { shortCode: string; prefix?: string };

const SEGMENT = /^[A-Za-z0-9_-]{1,50}$/;
const INVALID_LINK = "Enter a valid TinyUR short link or code.";

export function parseShortLinkInput(input: string): ShortLinkLookup | { error: string } {
  const value = input.trim();
  if (!value) return { error: INVALID_LINK };

  let path: string;
  const looksLikeUrl = /^[a-z][a-z\d+.-]*:/i.test(value) || value.startsWith("//") ||
    /^[^/\s]+\.[^/\s]+(?:[/?#]|$)/.test(value);

  if (looksLikeUrl) {
    let url: URL;
    try {
      url = new URL(
        /^[a-z][a-z\d+.-]*:/i.test(value) ? value :
          value.startsWith("//") ? `https:${value}` : `https://${value}`,
      );
    } catch {
      return { error: INVALID_LINK };
    }

    const hosts = new Set(["tinyur.in", "www.tinyur.in"]);
    try {
      if (process.env.NEXT_PUBLIC_APP_URL) {
        hosts.add(new URL(process.env.NEXT_PUBLIC_APP_URL).hostname);
      }
    } catch {
      // The public TinyUR hosts are still supported if configuration is missing.
    }

    if (!["http:", "https:"].includes(url.protocol) || !hosts.has(url.hostname) ||
        url.username || url.password) {
      return { error: "Only TinyUR links can be checked here." };
    }
    path = url.pathname;
  } else {
    path = value.split(/[?#]/, 1)[0];
  }

  try {
    const parts = path.replace(/^\/|\/$/g, "").split("/").map(decodeURIComponent);
    if (parts.length === 1 && SEGMENT.test(parts[0])) return { shortCode: parts[0] };
    if (parts.length === 2 && parts.every((part) => SEGMENT.test(part))) {
      return { prefix: parts[0].toLowerCase(), shortCode: parts[1] };
    }
  } catch {
    // Invalid percent escapes aren't a valid link.
  }
  return { error: INVALID_LINK };
}

export function shortLinkLookupUrl(tool: "unshorten" | "clicks", lookup: ShortLinkLookup): string {
  const prefix = lookup.prefix ? `?prefix=${encodeURIComponent(lookup.prefix)}` : "";
  return `/api/${tool}/${encodeURIComponent(lookup.shortCode)}${prefix}`;
}
