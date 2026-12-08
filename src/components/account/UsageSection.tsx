"use client";

import Link from "next/link";
import { useUsage } from "@/hooks/useAccount";

export default function UsageSection() {
  const { data: usage, isError } = useUsage();

  return (
    <div className="space-y-6">
      <section>
        <h2 className="mb-4 text-xl font-bold text-neutral-900">Account usage</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="Total links" value={usage?.totalLinks} />
          <StatCard label="Total clicks" value={usage?.totalClicks} />
          <StatCard label="Links this month" value={usage?.linksThisMonth} />
        </div>
        {isError && (
          <p className="mt-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">
            Could not load usage right now.
          </p>
        )}
      </section>

      <section className="border border-neutral-200 bg-white shadow-sm rounded-2xl p-6 sm:p-8">
        <h3 className="text-lg font-bold text-neutral-900">Recent links</h3>
        <p className="mt-1 text-sm text-neutral-500">Your most recently created short links.</p>

        {usage && usage.recentLinks.length === 0 && (
          <p className="mt-6 text-sm text-neutral-500">
            You haven&apos;t created any short links yet.
          </p>
        )}

        {usage && usage.recentLinks.length > 0 && (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-200 text-xs font-semibold tracking-wide text-neutral-500 uppercase">
                  <th className="py-2 pr-4">Short link</th>
                  <th className="py-2 pr-4">Destination</th>
                  <th className="py-2 pr-4">Clicks</th>
                  <th className="py-2">Created</th>
                </tr>
              </thead>
              <tbody>
                {usage.recentLinks.map((link) => (
                  <tr key={link.id} className="border-b border-neutral-100 last:border-0">
                    <td className="py-3 pr-4 font-semibold text-[#1f4cdb]">
                      <Link prefetch={false} href={`/${link.shortCode}`} target="_blank">
                        /{link.shortCode}
                      </Link>
                    </td>
                    <td className="max-w-[220px] truncate py-3 pr-4 text-neutral-600">
                      {link.originalUrl}
                    </td>
                    <td className="py-3 pr-4 text-neutral-600">{link.clicks}</td>
                    <td className="py-3 text-neutral-500">
                      {new Date(link.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number | undefined }) {
  return (
    <div className="border border-neutral-200 bg-white shadow-sm rounded-2xl p-5">
      <p className="text-xs font-semibold tracking-wide text-neutral-500 uppercase">{label}</p>
      <p className="mt-2 text-3xl font-bold text-neutral-900">{value ?? "—"}</p>
    </div>
  );
}
