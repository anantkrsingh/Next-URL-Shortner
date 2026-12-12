// Shared plan copy and INR prices for the pricing page, account, and checkout.

export type PlanId = "free" | "pro" | "bulk" | "enterprise";
export type BillingCycle = "monthly" | "yearly";

export type Plan = {
  id: PlanId;
  name: string;
  tagline: string;
  /**
   * Whole rupees. `monthly` is charged each time on monthly billing.
   * `yearlyMonthly` is the effective per-month rate shown when yearly
   * billing is selected — the actual one-time charge for the year
   * is `yearlyMonthly * 12` (see yearlyTotal()), not `yearlyMonthly` itself.
   */
  inr: { monthly: number; yearlyMonthly: number } | null;
  /** Can this plan be bought online, or is it "current"/"contact sales"? */
  payable: boolean;
  custom?: boolean;
  priceNote: string;
  cta: string;
  highlighted?: boolean;
  features: string[];
};

/** The actual one-time amount charged for a full year, in whole rupees. */
export function yearlyTotal(plan: Plan): number | null {
  return plan.inr ? plan.inr.yearlyMonthly * 12 : null;
}

/** The rupee amount charged right now for one checkout on this cycle. */
export function chargeAmount(plan: Plan, billingCycle: BillingCycle): number | null {
  if (!plan.inr) return null;
  return billingCycle === "monthly" ? plan.inr.monthly : yearlyTotal(plan);
}

export const PLANS: Plan[] = [
  {
    id: "free",
    name: "Free",
    tagline: "Shorten and share links at no cost",
    inr: null,
    payable: false,
    priceNote: "free forever",
    cta: "Current plan",
    features: [
      "Create short links on tinyur.in",
      "Pick a memorable custom alias",
      "Download a QR code for print or sharing",
      "Check how many times a link was clicked",
      "Find recently created links",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    tagline: "Put your brand on every campaign link",
    inr: { monthly: 199, yearlyMonthly: 119 },
    payable: true,
    priceNote: "per month",
    cta: "Upgrade to Pro",
    highlighted: true,
    features: [
      "Share short links on a domain you own",
      "Change the destination without reprinting your QR code",
      "Organize campaigns with readable link prefixes",
      "See click breakdowns by country, device, and referrer",
      "Create links from your own tools with an API key",
    ],
  },
  {
    id: "bulk",
    name: "Bulk & API",
    tagline: "Build links into your campaign workflows",
    inr: { monthly: 799, yearlyMonthly: 479 },
    payable: true,
    priceNote: "per month",
    cta: "Upgrade to Bulk",
    features: [
      "Automate link creation with the TinyUR API",
      "Use branded domains across campaigns",
      "Edit destinations without changing the shared link",
      "Measure clicks across campaigns in one dashboard",
    ],
  },
  {
    id: "enterprise",
    name: "Enterprise",
    tagline: "Talk to us about your link program",
    inr: null,
    payable: false,
    custom: true,
    priceNote: "custom pricing — talk to sales",
    cta: "Contact sales",
    features: [
      "Discuss your expected link and API volume",
      "Plan branded domains for your organization",
      "Get a quote based on your requirements",
    ],
  },
];

export function getPlan(id: string): Plan | undefined {
  return PLANS.find((p) => p.id === id);
}
