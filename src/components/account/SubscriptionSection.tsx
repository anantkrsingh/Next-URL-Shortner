"use client";

import { LoadingStatus, Skeleton } from "@/components/ui/skeleton";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { FiCheck } from "react-icons/fi";
import { PLANS, yearlyTotal, type BillingCycle, type Plan } from "@/lib/plans";
import { useSubscription } from "@/hooks/useSubscription";
import BillingDetailsModal from "./BillingDetailsModal";

const PAYMENT_BANNERS: Record<string, { tone: "success" | "error" | "pending"; text: string }> = {
  success: { tone: "success", text: "Payment received — your plan is now active." },
  failed: { tone: "error", text: "That payment didn't go through. No charge was made." },
  pending: { tone: "pending", text: "Your payment is still processing. This can take a minute." },
  error: { tone: "error", text: "Something went wrong starting checkout. Please try again." },
};

export default function SubscriptionSection() {
  const searchParams = useSearchParams();
  const paymentStatus = searchParams.get("payment");
  const banner = paymentStatus ? PAYMENT_BANNERS[paymentStatus] : null;

  const [yearly, setYearly] = useState(true);
  const [checkoutPlan, setCheckoutPlan] = useState<Plan | null>(null);

  const { data: subscription, isLoading: subscriptionLoading } = useSubscription();
  const currentPlanId = subscription?.plan ?? "free";
  const billingCycle: BillingCycle = yearly ? "yearly" : "monthly";

  return (
    <div className="space-y-6">
      {banner && (
        <div
          className={`rounded-xl px-4 py-3 text-sm ${
            banner.tone === "success"
              ? "bg-emerald-50 text-emerald-700"
              : banner.tone === "pending"
                ? "bg-amber-50 text-amber-700"
                : "bg-red-50 text-red-700"
          }`}
        >
          {banner.text}
        </div>
      )}

      <section className="border border-neutral-200 bg-white shadow-sm rounded-2xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-wide text-neutral-500 uppercase">
              Current plan
            </p>
            <h2 className="mt-1 text-2xl font-bold text-neutral-900 capitalize">
              {subscriptionLoading ? (
                <>
                  <LoadingStatus label="Loading subscription" />
                  <Skeleton className="h-8 w-32" />
                </>
              ) : currentPlanId === "bulk" ? "Bulk & API" : currentPlanId}
            </h2>
            {subscription?.currentPeriodEnd && (
              <p className="mt-1 text-xs text-neutral-500">
                Renews {new Date(subscription.currentPeriodEnd).toLocaleDateString()}
              </p>
            )}
          </div>
          <Link prefetch={false}
            href="/contact"
            className="light-input px-5 py-2.5 font-semibold text-neutral-900 transition-colors hover:bg-neutral-100"
          >
            Talk to sales
          </Link>
        </div>
      </section>

      <section>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-xl font-bold text-neutral-900">Plans</h2>
          <div className="flex items-center gap-1 rounded-full border border-neutral-200 bg-neutral-100 p-1">
            <button
              type="button"
              onClick={() => setYearly(true)}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
                yearly ? "bg-white text-neutral-900 shadow-sm" : "text-neutral-500 hover:text-neutral-900"
              }`}
            >
              Yearly
            </button>
            <button
              type="button"
              onClick={() => setYearly(false)}
              className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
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
            const isCurrent = plan.id === currentPlanId;

            return (
              <div
                key={plan.id}
                className={`border border-neutral-200 bg-white shadow-sm relative flex flex-col rounded-2xl p-6 ${
                  plan.highlighted ? "ring-2 ring-[#2c5ff6]" : ""
                }`}
              >
                {plan.highlighted && (
                  <span className="absolute -top-3 left-6 rounded-full bg-[#2c5ff6] px-3 py-1 text-xs font-bold text-neutral-900">
                    Branded links
                  </span>
                )}

                <h3 className="text-lg font-bold text-neutral-900">{plan.name}</h3>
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

                {isCurrent ? (
                  <span className="mt-6 block cursor-default rounded-xl bg-neutral-100 px-4 py-2.5 text-center font-semibold text-neutral-500">
                    Current plan
                  </span>
                ) : plan.payable ? (
                  <button
                    type="button"
                    onClick={() => setCheckoutPlan(plan)}
                    className="glass-btn mt-6 px-4 py-2.5 text-center font-semibold"
                  >
                    {plan.cta}
                  </button>
                ) : (
                  <Link prefetch={false}
                    href="/contact"
                    className="glass-btn mt-6 block px-4 py-2.5 text-center font-semibold"
                  >
                    {plan.cta}
                  </Link>
                )}
              </div>
            );
          })}
        </div>

        <p className="mt-6 text-xs text-neutral-500">
          Free links keep working after they drop off your recent links list.
          Bulk &amp; API adds API key creation and detailed click breakdowns to Pro’s branded link tools.
          Need a specific link or API volume?{" "}
          <Link prefetch={false} href="/contact" className="text-[#2c5ff6] hover:underline">
            Ask us before you buy
          </Link>
          . Plans are billed in INR.
        </p>
      </section>

      {checkoutPlan && (
        <BillingDetailsModal
          plan={checkoutPlan}
          billingCycle={billingCycle}
          onClose={() => setCheckoutPlan(null)}
        />
      )}
    </div>
  );
}
