"use client";

import { ProgressIndicator } from "@/components/ui/progress-indicator";
import { useState } from "react";
import Link from "next/link";
import { FiArrowLeft, FiLock } from "react-icons/fi";
import { hasAdvancedPlanAccess } from "@/lib/plan-access";
import { useSubscription } from "@/hooks/useSubscription";
import {
  useAnalyticsOverview,
  useUrlAnalytics,
  type BreakdownItem,
} from "@/hooks/usePremium";
import DateRangePickers from "./DateRangePickers";

const DAY_OPTIONS = [7, 30, 90] as const;

function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export default function AnalyticsSection() {
  const { data: subscription, isLoading: subLoading } = useSubscription();
  const isPremium =
    !!subscription &&
    subscription.plan !== "free" &&
    subscription.status === "active" &&
    (!subscription.currentPeriodEnd ||
      new Date(subscription.currentPeriodEnd) > new Date());

  const showBreakdowns = hasAdvancedPlanAccess(subscription);

  const [today] = useState(() => toIsoDate(new Date()));
  const [days, setDays] = useState<number>(30);
  const [isCustomRange, setIsCustomRange] = useState(false);
  const [fromDate, setFromDate] = useState(() =>
    toIsoDate(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000))
  );
  const [toDate, setToDate] = useState(() => toIsoDate(new Date()));
  const [selectedUrlId, setSelectedUrlId] = useState<string | null>(null);

  const validCustomRange =
    !isCustomRange || (!!fromDate && !!toDate && fromDate <= toDate);

  const rangeOpts = isCustomRange
    ? { days, from: fromDate, to: toDate }
    : { days };

  const overview = useAnalyticsOverview(
    rangeOpts,
    isPremium && !selectedUrlId && validCustomRange
  );
  const detail = useUrlAnalytics(
    selectedUrlId,
    rangeOpts,
    isPremium && !!selectedUrlId && validCustomRange
  );

  const activeData = selectedUrlId ? detail.data : overview.data;
  const isLoading = selectedUrlId ? detail.isLoading : overview.isLoading;
  const error = selectedUrlId ? detail.error : overview.error;

  const rangeLabel = isCustomRange ? `${fromDate} → ${toDate}` : `${days}d`;

  return (
    <div className="space-y-6">
      <section className="border border-neutral-200 bg-white shadow-sm rounded-2xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            {selectedUrlId && detail.data ? (
              <button
                type="button"
                onClick={() => setSelectedUrlId(null)}
                className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#1f4cdb] hover:text-neutral-900"
              >
                <FiArrowLeft className="h-3.5 w-3.5" /> Back to overview
              </button>
            ) : null}
            <h2 className="text-xl font-bold text-neutral-900">
              {selectedUrlId && detail.data
                ? `Analytics: ${detail.data.url.prefix ? `/${detail.data.url.prefix}` : ""}/${detail.data.url.customAlias || detail.data.url.shortCode}`
                : "Click analytics"}
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              {selectedUrlId && detail.data
                ? detail.data.url.originalUrl
                : showBreakdowns
                  ? "Geo, device, OS, browser, and referrer insights across your links."
                  : "Track total clicks and clicks over time."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!isPremium && !subLoading ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-neutral-100 px-3 py-1 text-xs font-semibold text-neutral-600">
                <FiLock className="h-3 w-3" /> Pro feature
              </span>
            ) : (
              <div className="flex rounded-xl bg-neutral-50 p-1">
                {DAY_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      setIsCustomRange(false);
                      setDays(opt);
                    }}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                      !isCustomRange && days === opt
                        ? "bg-neutral-100 text-neutral-900"
                        : "text-neutral-500 hover:text-neutral-900"
                    }`}
                  >
                    {opt}d
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setIsCustomRange(true)}
                  className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                    isCustomRange
                      ? "bg-neutral-100 text-neutral-900"
                      : "text-neutral-500 hover:text-neutral-900"
                  }`}
                >
                  Custom
                </button>
              </div>
            )}
          </div>
        </div>

        {isPremium && isCustomRange && (
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-neutral-200 bg-neutral-50 p-3">
            <DateRangePickers
              fromDate={fromDate}
              toDate={toDate}
              maxDate={today}
              onFromChange={setFromDate}
              onToChange={setToDate}
            />
            {!validCustomRange && (
              <p className="text-xs text-red-600">
                &ldquo;From&rdquo; date must be on or before &ldquo;To&rdquo; date.
              </p>
            )}
          </div>
        )}

        {!isPremium && !subLoading && (
          <div className="mt-6 rounded-xl border border-neutral-200 bg-neutral-50 p-5">
            <p className="text-sm text-neutral-700">
              Upgrade to Pro for click totals and trends, or Bulk &amp; API for country,
              device, browser, and referrer breakdowns.
            </p>
            <Link
              href="/pricing"
              className="glass-btn mt-4 inline-block px-4 py-2 text-sm font-semibold"
            >
              View plans
            </Link>
          </div>
        )}

        {isPremium && error && (
          <p className="mt-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">
            {error.message}
          </p>
        )}
      </section>

      {isPremium && (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {!selectedUrlId && overview.data ? (
              <>
                <StatCard label="Total links" value={overview.data.totalLinks} />
                <StatCard label="Prefixed links" value={overview.data.prefixedLinks} />
                <StatCard label="Total clicks" value={overview.data.totalClicks} />
                <StatCard
                  label={`Clicks (${rangeLabel})`}
                  value={overview.data.periodClicks}
                />
              </>
            ) : (
              <>
                <StatCard
                  label="Total clicks"
                  value={detail.data?.url.totalClicks}
                />
                <StatCard
                  label={`Clicks (${rangeLabel})`}
                  value={detail.data?.periodClicks}
                />
                {showBreakdowns && (
                  <>
                    <StatCard
                      label="Top country"
                      value={detail.data?.countries[0]?.name ?? "—"}
                    />
                    <StatCard
                      label="Top device"
                      value={detail.data?.devices[0]?.name ?? "—"}
                    />
                  </>
                )}
              </>
            )}
          </div>

          {activeData && (
            <>
              <section className="border border-neutral-200 bg-white shadow-sm rounded-2xl p-6 sm:p-8">
                <h3 className="text-base font-bold text-neutral-900">
                  {isCustomRange
                    ? `Clicks (${fromDate} to ${toDate})`
                    : `Clicks over last ${days} days`}
                </h3>
                {activeData.timeline.length === 0 ? (
                  <p className="mt-4 text-sm text-neutral-500">
                    No click events recorded in this period yet.
                  </p>
                ) : (
                  <TimelineBars timeline={activeData.timeline} />
                )}
              </section>

              {showBreakdowns && (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <BreakdownCard title="Countries" items={activeData.countries} />
                  <BreakdownCard title="Devices" items={activeData.devices} />
                  <BreakdownCard title="Browsers" items={activeData.browsers} />
                  <BreakdownCard title="Referrers" items={activeData.referrers} />
                </div>
              )}
            </>
          )}

          {!selectedUrlId && overview.data && overview.data.topLinks.length > 0 && (
            <section className="border border-neutral-200 bg-white shadow-sm rounded-2xl p-6 sm:p-8">
              <h3 className="text-lg font-bold text-neutral-900">Top links</h3>
              <p className="mt-1 text-sm text-neutral-500">
                Click any link to inspect its individual analytics.
              </p>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[480px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-neutral-200 text-xs font-semibold tracking-wide text-neutral-500 uppercase">
                      <th className="py-2 pr-4">Short link</th>
                      <th className="py-2 pr-4">Destination</th>
                      <th className="py-2">Clicks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {overview.data.topLinks.map((link) => {
                      const code = link.customAlias || link.shortCode;
                      const path = link.prefix
                        ? `/${link.prefix}/${code}`
                        : `/${code}`;

                      return (
                        <tr
                          key={link.id}
                          onClick={() => setSelectedUrlId(link.id)}
                          className="cursor-pointer border-b border-neutral-100 transition-colors hover:bg-neutral-50 last:border-0"
                        >
                          <td className="py-3 pr-4 font-semibold text-[#1f4cdb]">
                            {path}
                          </td>
                          <td className="max-w-[260px] truncate py-3 pr-4 text-neutral-600">
                            {link.originalUrl}
                          </td>
                          <td className="py-3 font-medium text-neutral-900">
                            {link.clicks}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {isLoading && (
            <p className="text-sm text-neutral-500"><ProgressIndicator label="Loading analytics" /></p>
          )}
        </>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
}: {
  label: string;
  value: number | string | undefined;
}) {
  return (
    <div className="border border-neutral-200 bg-white shadow-sm rounded-2xl p-5">
      <p className="text-xs font-semibold tracking-wide text-neutral-500 uppercase">
        {label}
      </p>
      <p className="mt-2 text-2xl font-bold text-neutral-900 sm:text-3xl">
        {value ?? "—"}
      </p>
    </div>
  );
}

function TimelineBars({
  timeline,
}: {
  timeline: Array<{ date: string; clicks: number }>;
}) {
  const max = Math.max(...timeline.map((t) => t.clicks), 1);

  return (
    <div className="mt-5 flex h-36 items-end gap-1.5 overflow-x-auto pb-1">
      {timeline.map((point) => {
        const heightPct = Math.max((point.clicks / max) * 100, 6);

        return (
          <div
            key={point.date}
            className="group flex min-w-[20px] flex-1 flex-col items-center justify-end gap-1"
            title={`${point.date}: ${point.clicks} clicks`}
          >
            <span className="text-[10px] text-neutral-500 opacity-0 transition-opacity group-hover:opacity-100">
              {point.clicks}
            </span>
            <div
              className="w-full max-w-[28px] rounded-t-md bg-[#2c5ff6]/60 transition-colors group-hover:bg-[#2c5ff6]"
              style={{ height: `${heightPct}%` }}
            />
            <span className="text-[10px] text-neutral-400">
              {point.date.slice(5)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function BreakdownCard({
  title,
  items,
}: {
  title: string;
  items: BreakdownItem[];
}) {
  const total = items.reduce((s, i) => s + i.count, 0) || 1;

  return (
    <section className="border border-neutral-200 bg-white shadow-sm rounded-2xl p-5 sm:p-6">
      <h3 className="text-sm font-bold tracking-wide text-neutral-700 uppercase">
        {title}
      </h3>
      {items.length === 0 ? (
        <p className="mt-4 text-sm text-neutral-400">No data yet.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {items.slice(0, 6).map((item) => {
            const pct = Math.round((item.count / total) * 100);

            return (
              <li key={item.name}>
                <div className="flex justify-between text-xs font-medium text-neutral-700">
                  <span className="truncate pr-2">{item.name}</span>
                  <span className="shrink-0 text-neutral-500">
                    {item.count} ({pct}%)
                  </span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-neutral-100">
                  <div
                    className="h-full rounded-full bg-[#2c5ff6]/80"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
