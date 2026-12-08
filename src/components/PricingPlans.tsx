"use client";

import { useState } from "react";
import Link from "next/link";
import { FiCheck } from "react-icons/fi";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PLANS, yearlyTotal, type Plan } from "@/lib/plans";
import { useCurrentUser } from "@/hooks/useAuth";
import { useAuthStore } from "@/store/useAuthStore";

function ctaFor(plan: Plan, signedIn: boolean): { label: string; href: string } {
  if (plan.custom) return { label: "Contact sales", href: "/contact" };
  if (!plan.payable) return { label: "Get started free", href: "/signup" };
  return {
    label: plan.cta,
    href: signedIn ? "/account/subscription" : "/signup",
  };
}

export default function PricingPlans() {
  useCurrentUser(); // populates the auth store so CTAs know where to send a visitor
  const user = useAuthStore((s) => s.user);
  const [yearly, setYearly] = useState(true);

  return (
    <div>
      <div className="mb-10 flex justify-center">
        <div className="flex items-center gap-1 rounded-full border border-neutral-200 bg-neutral-100 p-1">
          <button
            type="button"
            onClick={() => setYearly(true)}
            aria-pressed={yearly}
            className={`rounded-full px-5 py-1.5 text-sm font-semibold transition-colors ${
              yearly ? "bg-white text-neutral-900 shadow-sm" : "text-neutral-500 hover:text-neutral-900"
            }`}
          >
            Yearly
          </button>
          <button
            type="button"
            onClick={() => setYearly(false)}
            aria-pressed={!yearly}
            className={`rounded-full px-5 py-1.5 text-sm font-semibold transition-colors ${
              !yearly ? "bg-white text-neutral-900 shadow-sm" : "text-neutral-500 hover:text-neutral-900"
            }`}
          >
            Monthly
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {PLANS.map((plan) => {
          const inrPrice = plan.inr ? (yearly ? plan.inr.yearlyMonthly : plan.inr.monthly) : null;
          const cta = ctaFor(plan, Boolean(user));

          return (
            <Card
              key={plan.id}
              className={`relative gap-0 border-neutral-200 bg-white text-neutral-900 shadow-sm transition-shadow hover:shadow-md ${
                plan.highlighted ? "border-transparent ring-2 ring-[#2c5ff6]" : ""
              }`}
            >
              {plan.highlighted && (
                <span className="absolute -top-3 left-6 rounded-full bg-[#2c5ff6] px-3 py-1 text-xs font-semibold text-white shadow-sm">
                  Most popular
                </span>
              )}

              <h2 className="text-lg font-bold text-neutral-900">{plan.name}</h2>
              <p className="mt-1 text-sm text-neutral-500">{plan.tagline}</p>

              <div className="mt-4">
                {plan.custom ? (
                  <p className="text-3xl font-bold text-neutral-900">Custom</p>
                ) : inrPrice !== null ? (
                  <p className="text-3xl font-bold text-neutral-900">
                    ₹{inrPrice.toLocaleString("en-IN")}
                    <span className="text-base font-normal text-neutral-500">/mo</span>
                  </p>
                ) : (
                  <p className="text-3xl font-bold text-neutral-900">Free</p>
                )}
                <p className="mt-1 text-xs text-neutral-500">
                  {plan.inr
                    ? yearly
                      ? `billed ₹${yearlyTotal(plan)!.toLocaleString("en-IN")} once a year`
                      : "billed monthly"
                    : plan.priceNote}
                </p>
              </div>

              <ul className="mt-6 flex-1 space-y-2.5">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-sm text-neutral-600">
                    <FiCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#2c5ff6]" />
                    {feature}
                  </li>
                ))}
              </ul>

              <Button asChild variant={plan.highlighted ? "default" : "outline"} className="mt-6 w-full">
                <Link prefetch={false} href={cta.href}>
                  {cta.label}
                </Link>
              </Button>
            </Card>
          );
        })}
      </div>

      <p className="mt-6 text-center text-xs text-neutral-500">
        Feature lists are modeled on TinyURL&apos;s publicly listed plans, priced
        in INR. Checkout runs through Dodo Payments. Paid plans are refundable within
        48 hours — see the{" "}
        <Link prefetch={false} href="/refund-policy" className="text-[#2c5ff6] hover:underline">
          Refund Policy
        </Link>
        .
      </p>
    </div>
  );
}
