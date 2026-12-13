// Keep top-level site routes and infrastructure out of the shared link namespace.
export const MOVED_BLOG_SLUGS = [
  "how-url-shortners-work",
  "branded-links-guide",
  "url-shortening-best-practices",
  "white-hat-seo",
  "black-hat-seo",
  "white-hat-seo-vs-black-hat-seo",
  "react-vs-nextjs",
  "sql-vs-nosql",
  "symmetric-vs-asymmetric-encryption",
  "salting-and-hashing",
] as const;

const SITE_ROUTES = new Set([
  "about-us", "account", "analytics", "api", "api-docs", "blogs", "click-counter",
  "contact", "cookie-policy", "login", "pricing", "privacy-policy", "refund-policy",
  "signup", "terms-of-service", "text-to-qr", "unshorten", "_next", "_vercel",
  ...MOVED_BLOG_SLUGS,
]);

const HELD_SEGMENTS = new Set(["admin", "auth", "dashboard", "health", "static"]);

export function isSiteRouteSegment(segment: string): boolean {
  const normalized = segment.trim().toLowerCase();
  // File-like paths are reserved for public assets.
  return normalized.includes(".") || SITE_ROUTES.has(normalized);
}

export function isReservedLinkSegment(segment: string): boolean {
  return isSiteRouteSegment(segment) || HELD_SEGMENTS.has(segment.trim().toLowerCase());
}
