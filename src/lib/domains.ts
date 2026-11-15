import { Resolver } from "node:dns/promises";
import { randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import type { Domain } from "../../generated/prisma";

export const TXT_PREFIX = "_tinyur-verify";

// ponytail: tiny public-suffix list, swap for `tldts` if users hit exotic TLDs.
const TWO_PART_SUFFIXES = new Set([
  "co.in", "net.in", "org.in", "firm.in", "gen.in", "ind.in",
  "co.uk", "org.uk", "com.au", "net.au", "co.nz", "com.br", "co.jp",
]);

const HOSTNAME_RE = /^(?=.{1,253}$)(?!-)([a-z0-9-]{1,63}(?<!-)\.)+[a-z]{2,63}$/;

/** Normalises user input ("https://Go.Brand.com/") → "go.brand.com", or null if invalid. */
export function normalizeHostname(input: string): string | null {
  const host = input.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/[/?#].*$/, "").replace(/\.$/, "");
  return HOSTNAME_RE.test(host) ? host : null;
}

export function isRootDomain(hostname: string): boolean {
  const labels = hostname.split(".");
  const suffixLen = TWO_PART_SUFFIXES.has(labels.slice(-2).join(".")) ? 2 : 1;
  return labels.length === suffixLen + 1;
}

export function newVerificationToken() {
  return randomBytes(16).toString("hex");
}

export function domainServer() {
  return {
    ip: process.env.DOMAIN_SERVER_IP || "",
    dns: (process.env.DOMAIN_SERVER_DNS || "").toLowerCase().replace(/\.$/, ""),
  };
}

/** DNS records the user must add, shaped for display. */
export function requiredRecords(domain: Pick<Domain, "hostname" | "isRoot" | "verificationToken" | "txtVerified" | "routingVerified">) {
  const { ip, dns } = domainServer();
  return [
    domain.isRoot
      ? { type: "A", name: "@", value: ip, verified: domain.routingVerified }
      : { type: "CNAME", name: domain.hostname, value: dns, verified: domain.routingVerified },
    {
      type: "TXT",
      name: `${TXT_PREFIX}.${domain.hostname}`,
      value: domain.verificationToken,
      verified: domain.txtVerified,
    },
  ];
}

// Public resolvers so we see what the internet sees, not a stale local cache.
const resolver = new Resolver({ timeout: 5000, tries: 2 });
resolver.setServers(["1.1.1.1", "8.8.8.8"]);

const safe = <T>(p: Promise<T[]>) => p.catch(() => [] as T[]);
const clean = (s: string) => s.toLowerCase().replace(/\.$/, "");

/** Looks up the domain's DNS and persists the result. */
export async function checkDomain(domain: Domain): Promise<Domain> {
  const { ip, dns } = domainServer();

  const [txt, a, cname] = await Promise.all([
    safe(resolver.resolveTxt(`${TXT_PREFIX}.${domain.hostname}`)),
    safe(resolver.resolve4(domain.hostname)),
    domain.isRoot ? Promise.resolve([] as string[]) : safe(resolver.resolveCname(domain.hostname)),
  ]);

  const txtVerified = txt.some((chunks) => chunks.join("") === domain.verificationToken);
  const routingVerified = domain.isRoot
    ? !!ip && a.includes(ip)
    : (!!dns && cname.map(clean).includes(dns)) || (!!ip && a.includes(ip)); // flattened CNAMEs show up as A
  const verified = txtVerified && routingVerified;

  return prisma.domain.update({
    where: { id: domain.id },
    data: { txtVerified, routingVerified, verified, active: verified, lastCheckedAt: new Date() },
  });
}

export function serializeDomain(domain: Domain) {
  return {
    id: domain.id,
    hostname: domain.hostname,
    isRoot: domain.isRoot,
    verified: domain.verified,
    active: domain.active,
    lastCheckedAt: domain.lastCheckedAt,
    createdAt: domain.createdAt,
    records: requiredRecords(domain),
  };
}
