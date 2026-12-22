"use client";

import { LoadingStatus, Skeleton } from "@/components/ui/skeleton";
import { FiFileText } from "react-icons/fi";
import { useInvoices } from "@/hooks/useSubscription";

const STATUS_STYLES: Record<string, string> = {
  completed: "bg-emerald-50 text-emerald-700",
  pending: "bg-amber-50 text-amber-700",
  failed: "bg-red-50 text-red-700",
};

const PLAN_LABELS: Record<string, string> = {
  free: "Free",
  pro: "Pro",
  bulk: "Bulk & API",
  enterprise: "Enterprise",
};

export default function InvoicesSection() {
  const { data: invoices, isLoading } = useInvoices();

  return (
    <section className="border border-neutral-200 bg-white shadow-sm rounded-2xl p-6 sm:p-8">
      <h2 className="text-xl font-bold text-neutral-900">Invoices</h2>
      <p className="mt-1 text-sm text-neutral-500">
        Every checkout attempt, successful or not.
      </p>

      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[480px] text-left text-sm">
          <thead>
            <tr className="border-b border-neutral-200 text-xs font-semibold tracking-wide text-neutral-500 uppercase">
              <th className="py-2 pr-4">Date</th>
              <th className="py-2 pr-4">Plan</th>
              <th className="py-2 pr-4">Amount</th>
              <th className="py-2">Status</th>
            </tr>
          </thead>
          {isLoading && (
            <tbody aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <tr key={i} className="border-b border-neutral-100 last:border-0">
                  <td className="py-3.5 pr-4"><Skeleton className="h-4 w-20" /></td>
                  <td className="py-3.5 pr-4"><Skeleton className="h-4 w-32" /></td>
                  <td className="py-3.5 pr-4"><Skeleton className="h-4 w-16" /></td>
                  <td className="py-3.5"><Skeleton className="h-6 w-20 rounded-full" /></td>
                </tr>
              ))}
            </tbody>
          )}
          {invoices && invoices.length > 0 && (
            <tbody>
              {invoices.map((invoice) => (
                <tr key={invoice.id} className="border-b border-neutral-100 last:border-0">
                  <td className="py-3 pr-4 text-neutral-600">
                    {new Date(invoice.createdAt).toLocaleDateString()}
                  </td>
                  <td className="py-3 pr-4 text-neutral-600">
                    {PLAN_LABELS[invoice.plan] ?? invoice.plan}{" "}
                    <span className="text-neutral-500">· {invoice.billingCycle}</span>
                  </td>
                  <td className="py-3 pr-4 text-neutral-600">
                    ₹{(invoice.amount / 100).toLocaleString("en-IN")}
                  </td>
                  <td className="py-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
                        STATUS_STYLES[invoice.status] ?? "bg-neutral-100 text-neutral-500"
                      }`}
                    >
                      {invoice.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          )}
        </table>

        {isLoading && <LoadingStatus label="Loading invoices" />}

        {!isLoading && invoices && invoices.length === 0 && (
          <div className="flex flex-col items-center gap-3 py-12 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-neutral-100">
              <FiFileText className="h-5 w-5 text-neutral-500" />
            </span>
            <p className="text-sm font-semibold text-neutral-600">No invoices yet</p>
            <p className="max-w-sm text-sm text-neutral-400">
              You&apos;re on the Free plan, so there&apos;s nothing to bill. Invoices
              will show up here automatically once you upgrade to a paid plan.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
