"use client";

import { PendingAction } from "@/components/ui/progress-indicator";
import { Skeleton, SkeletonGroup } from "@/components/ui/skeleton";
import { FormEvent, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { FiX } from "react-icons/fi";
import { chargeAmount, type Plan } from "@/lib/plans";
import { useAuthStore } from "@/store/useAuthStore";
import {
  useBillingDetails,
  useSaveBillingDetails,
  type BillingDetails,
  type BillingDetailsInput,
} from "@/hooks/useBillingDetails";
import { useCheckout } from "@/hooks/useSubscription";

const GST_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

const EMPTY_FORM: BillingDetailsInput = {
  fullName: "",
  email: "",
  phone: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  state: "",
  postalCode: "",
  country: "India",
  isBusiness: false,
  gstNumber: "",
};

function formFromDetails(details: BillingDetails): BillingDetailsInput {
  return {
    fullName: details.fullName,
    email: details.email,
    phone: details.phone,
    addressLine1: details.addressLine1,
    addressLine2: details.addressLine2 ?? "",
    city: details.city,
    state: details.state,
    postalCode: details.postalCode,
    country: details.country,
    isBusiness: details.isBusiness,
    gstNumber: details.gstNumber ?? "",
  };
}

export default function BillingDetailsModal({
  plan,
  billingCycle,
  onClose,
}: {
  plan: Plan;
  billingCycle: "monthly" | "yearly";
  onClose: () => void;
}) {
  const authUser = useAuthStore((s) => s.user);
  const { data: billingDetails, isLoading } = useBillingDetails();
  const saveBillingDetails = useSaveBillingDetails();
  const checkout = useCheckout();

  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState<BillingDetailsInput>(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [checkoutError, setCheckoutError] = useState("");

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [onClose]);

  // Once billing details finish their first load, decide whether to show
  // the form or the summary, and seed the form either from saved details
  // or the account. Adjusted during render (React's documented pattern for
  // resetting state on a prop/query transition) rather than in an effect,
  // so it happens exactly once for the loading -> loaded transition.
  const [wasLoading, setWasLoading] = useState(true);
  if (wasLoading && !isLoading) {
    setWasLoading(false);
    if (billingDetails) {
      setForm(formFromDetails(billingDetails));
      setIsEditing(false);
    } else {
      setForm({ ...EMPTY_FORM, fullName: authUser?.name ?? "", email: authUser?.email ?? "" });
      setIsEditing(true);
    }
  }

  // The actual charge: 12 months upfront on yearly billing, not the
  // per-month figure shown on the plan card.
  const price = chargeAmount(plan, billingCycle);

  const updateField = <K extends keyof BillingDetailsInput>(key: K, value: BillingDetailsInput[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (
      !form.fullName.trim() ||
      !form.email.trim() ||
      !form.phone.trim() ||
      !form.addressLine1.trim() ||
      !form.city.trim() ||
      !form.state.trim() ||
      !form.postalCode.trim()
    ) {
      setFormError("Please fill in every required field.");
      return;
    }

    if (form.isBusiness && !GST_REGEX.test((form.gstNumber || "").toUpperCase())) {
      setFormError("Please enter a valid 15-character GST number.");
      return;
    }

    try {
      await saveBillingDetails.mutateAsync(form);
      setIsEditing(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not save billing details.");
    }
  };

  const handlePayNow = async () => {
    setCheckoutError("");
    try {
      const result = await checkout.mutateAsync({ planId: plan.id, billingCycle });
      // Dodo uses a hosted checkout page — send the
      // shopper there and let the callback route bring them back.
      window.location.assign(result.redirectUrl);
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : "Could not start checkout.");
    }
  };

  const fieldClass = "w-full light-input px-3.5 py-2.5 text-sm disabled:opacity-60";
  const labelClass = "mb-1 block text-xs font-semibold text-neutral-600";

  if (typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-neutral-900/40 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="billing-modal-title"
        className="relative border border-neutral-200 bg-white shadow-xl max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl p-6 sm:p-8"
      >
        <button
          type="button"
          onClick={onClose}
          autoFocus
          className="absolute top-3 right-3 rounded-lg p-3 text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
          aria-label="Close"
        >
          <FiX className="h-5 w-5" />
        </button>

        <h2 id="billing-modal-title" className="pr-10 text-xl font-bold text-neutral-900">
          {isEditing ? "Billing details" : "Confirm your purchase"}
        </h2>
        <p className="mt-1 text-sm text-neutral-500">
          {plan.name} · billed {billingCycle}
        </p>

        {isLoading ? (
          <SkeletonGroup label="Loading billing details" className="mt-6 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="space-y-1.5">
                  <Skeleton className="h-3.5 w-20" />
                  <Skeleton className="h-11 w-full rounded-xl" />
                </div>
              ))}
            </div>
            <div className="space-y-1.5">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-11 w-full rounded-xl" />
            </div>
            <Skeleton className="h-11 w-full rounded-xl" />
          </SkeletonGroup>
        ) : isEditing ? (
          <form onSubmit={handleSave} className="mt-6 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Full name</label>
                <input
                  required
                  value={form.fullName}
                  onChange={(e) => updateField("fullName", e.target.value)}
                  disabled={saveBillingDetails.isPending}
                  className={fieldClass}
                />
              </div>
              <div>
                <label className={labelClass}>Email</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => updateField("email", e.target.value)}
                  disabled={saveBillingDetails.isPending}
                  className={fieldClass}
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>Phone</label>
              <input
                type="tel"
                required
                value={form.phone}
                onChange={(e) => updateField("phone", e.target.value)}
                disabled={saveBillingDetails.isPending}
                className={fieldClass}
              />
            </div>

            <div>
              <label className={labelClass}>Address line 1</label>
              <input
                required
                value={form.addressLine1}
                onChange={(e) => updateField("addressLine1", e.target.value)}
                disabled={saveBillingDetails.isPending}
                className={fieldClass}
              />
            </div>
            <div>
              <label className={labelClass}>Address line 2 (optional)</label>
              <input
                value={form.addressLine2}
                onChange={(e) => updateField("addressLine2", e.target.value)}
                disabled={saveBillingDetails.isPending}
                className={fieldClass}
              />
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="col-span-1 sm:col-span-2">
                <label className={labelClass}>City</label>
                <input
                  required
                  value={form.city}
                  onChange={(e) => updateField("city", e.target.value)}
                  disabled={saveBillingDetails.isPending}
                  className={fieldClass}
                />
              </div>
              <div>
                <label className={labelClass}>State</label>
                <input
                  required
                  value={form.state}
                  onChange={(e) => updateField("state", e.target.value)}
                  disabled={saveBillingDetails.isPending}
                  className={fieldClass}
                />
              </div>
              <div>
                <label className={labelClass}>PIN code</label>
                <input
                  required
                  value={form.postalCode}
                  onChange={(e) => updateField("postalCode", e.target.value)}
                  disabled={saveBillingDetails.isPending}
                  className={fieldClass}
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>Country</label>
              <input
                required
                value={form.country}
                onChange={(e) => updateField("country", e.target.value)}
                disabled={saveBillingDetails.isPending}
                className={fieldClass}
              />
            </div>

            <label className="flex items-center gap-2 pt-1 text-sm text-neutral-700">
              <input
                type="checkbox"
                checked={form.isBusiness}
                onChange={(e) => updateField("isBusiness", e.target.checked)}
                disabled={saveBillingDetails.isPending}
                className="h-4 w-4 rounded border-neutral-300 bg-neutral-100 accent-[#2c5ff6]"
              />
              Purchasing as a business
            </label>

            {form.isBusiness && (
              <div>
                <label className={labelClass}>GST number</label>
                <input
                  required
                  maxLength={15}
                  value={form.gstNumber}
                  onChange={(e) => updateField("gstNumber", e.target.value.toUpperCase())}
                  disabled={saveBillingDetails.isPending}
                  placeholder="22AAAAA0000A1Z5"
                  className={`${fieldClass} uppercase`}
                />
              </div>
            )}

            {formError && (
              <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">{formError}</p>
            )}

            <div className="flex items-center gap-3 pt-2">
              {billingDetails && (
                <button
                  type="button"
                  onClick={() => {
                    setForm(formFromDetails(billingDetails));
                    setFormError("");
                    setIsEditing(false);
                  }}
                  disabled={saveBillingDetails.isPending}
                  className="light-input px-5 py-2.5 text-sm font-semibold text-neutral-900 transition-colors hover:bg-neutral-100"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={saveBillingDetails.isPending}
                className="glass-btn px-5 py-2.5 text-sm font-semibold disabled:opacity-60"
              >
                <PendingAction pending={saveBillingDetails.isPending} label="Saving…">Save & continue</PendingAction>
              </button>
            </div>
          </form>
        ) : billingDetails ? (
          <div className="mt-6 space-y-6">
            <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 text-sm text-neutral-700">
                  <p className="font-semibold text-neutral-900">{billingDetails.fullName}</p>
                  <p className="text-neutral-500">{billingDetails.email}</p>
                  <p className="text-neutral-500">{billingDetails.phone}</p>
                  <p className="mt-2 text-neutral-500">
                    {billingDetails.addressLine1}
                    {billingDetails.addressLine2 ? `, ${billingDetails.addressLine2}` : ""}
                    <br />
                    {billingDetails.city}, {billingDetails.state} {billingDetails.postalCode}
                    <br />
                    {billingDetails.country}
                  </p>
                  {billingDetails.isBusiness && (
                    <p className="mt-2 text-neutral-500">
                      GSTIN: <span className="font-mono">{billingDetails.gstNumber}</span>
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="shrink-0 text-sm font-semibold text-[#2c5ff6] hover:text-[#1f4cdb]"
                >
                  Edit
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
              <p className="text-xs font-semibold tracking-wide text-neutral-500 uppercase">
                Order summary
              </p>
              <div className="mt-3 flex items-center justify-between text-sm">
                <span className="text-neutral-600">
                  {plan.name} ({billingCycle === "yearly" ? "12 months, billed now" : "1 month"})
                </span>
                <span className="font-semibold text-neutral-900">₹{price?.toLocaleString("en-IN")}</span>
              </div>
              {billingCycle === "yearly" && plan.inr && (
                <p className="mt-1 text-xs text-neutral-500">
                  ₹{plan.inr.yearlyMonthly.toLocaleString("en-IN")}/mo equivalent
                </p>
              )}
              <div className="mt-2 flex items-center justify-between border-t border-neutral-200 pt-2 text-sm font-bold">
                <span className="text-neutral-900">Total</span>
                <span className="text-neutral-900">₹{price?.toLocaleString("en-IN")}</span>
              </div>
            </div>

            {checkoutError && (
              <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">
                {checkoutError}
              </p>
            )}

            <button
              type="button"
              onClick={handlePayNow}
              disabled={checkout.isPending}
              className="glass-btn w-full px-5 py-3 font-semibold disabled:opacity-60"
            >
              <PendingAction pending={checkout.isPending} label="Starting checkout…">Pay now</PendingAction>
            </button>
          </div>
        ) : null}
      </div>
    </div>,
    document.body
  );
}
