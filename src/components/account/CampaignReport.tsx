"use client";

import { useState } from "react";
import CampaignSelect from "./CampaignSelect";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Skeleton, SkeletonGroup } from "@/components/ui/skeleton";
import { apiFetch } from "@/lib/api";
import {
  type Campaign,
  type CampaignLink,
  dimensions,
  type Metrics,
  type reportMetrics,
  windowDays,
} from "@/lib/campaigns";
import type { BreakdownItem } from "@/hooks/usePremium";
import DateRangePickers from "./DateRangePickers";
import { BreakdownCard } from "./AnalyticsSection";

type Report = ReturnType<typeof reportMetrics> & {
  timeline: { date: string; clicks: number }[];
  countries: BreakdownItem[];
  devices: BreakdownItem[];
  referrers: BreakdownItem[];
};

const outcomes = ["registrations", "enquiries"] as const;
const panel = "rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-6";
function rate(metric: Metrics["registrations"]) {
  return metric.eligible ? metric.converted / metric.eligible : null;
}
function percent(value: number) {
  return (value * 100).toLocaleString(undefined, { maximumFractionDigits: 2 }) + "%";
}

export default function CampaignReport({
  campaign,
  links,
  hasKey,
  userId,
}: {
  campaign: Campaign;
  links: CampaignLink[];
  hasKey: boolean;
  userId: string;
}) {
  const [today] = useState(() => new Date().toISOString().slice(0, 10));
  const [from, setFrom] = useState(() =>
    new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10),
  );
  const [to, setTo] = useState(today);
  const query = useQuery({
    queryKey: ["campaigns", userId, campaign.id, from, to],
    queryFn: () =>
      apiFetch<Report>(
        "/api/campaigns/report?" + new URLSearchParams({ campaign: campaign.id, from, to }),
      ),
    retry: false,
  });
  const report = query.data;
  const max = Math.max(1, ...(report?.timeline.map((d) => d.clicks) ?? []));
  // Outcomes appear only for campaigns that track them, or that have outcome data in this range.
  const shown = report ? outcomes.filter((key) => campaign[key] || report.total[key].eligible > 0) : [];
  return (
    <>
      <section className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-lg font-bold">Campaign performance</h2>
          <DateRangePickers
            fromDate={from}
            toDate={to}
            maxDate={today}
            onFromChange={setFrom}
            onToChange={setTo}
          />
          <Button
            variant="outline"
            size="sm"
            disabled={query.isFetching}
            onClick={() => query.refetch()}
          >
            {query.isFetching ? "Loading…" : "Refresh"}
          </Button>
        </div>
        {query.isPending ? (
          <ReportSkeleton />
        ) : query.error ? (
          <p className="mt-4 text-red-700" role="alert">
            {query.error.message}
          </p>
        ) : (
          report && (
            <>
              <dl className="my-6 grid gap-4 sm:grid-cols-3">
                <div>
                  <dt>Recorded clicks</dt>
                  <dd className="text-3xl font-bold">{report.total.clicks.toLocaleString()}</dd>
                </div>
                {shown.map((key) => {
                  const metric = report.total[key];
                  const ratio = rate(metric);
                  return (
                    <div key={key}>
                      <dt>{key === "registrations" ? "Registrations" : "Exhibitor enquiries"}</dt>
                      {ratio === null ? (
                        <dd className="mt-1 font-semibold text-neutral-600">
                          {hasKey && campaign[key] ? "No eligible clicks" : "Tracking off"}
                        </dd>
                      ) : (
                        <dd>
                          <span className="text-3xl font-bold">{metric.events}</span>
                          <p className="text-neutral-600">
                            {percent(ratio)} · {metric.converted} of {metric.eligible} eligible clicks
                          </p>
                          {(!hasKey || !campaign[key]) && <p>Tracking off for new clicks</p>}
                        </dd>
                      )}
                    </div>
                  );
                })}
              </dl>
              {report.total.clicks ? (
                <>
                  <h3 className="font-semibold">Daily clicks</h3>
                  <div className="mt-2 text-xs text-neutral-600">Peak {max.toLocaleString()}</div>
                  <div className="flex h-24 items-end justify-around border-b border-neutral-300">
                    {report.timeline.map((d) => (
                      <div
                        key={d.date}
                        className="max-w-10 flex-1 rounded-t-sm bg-[#2c5ff6] hover:bg-[#1f4cdb]"
                        title={d.date + " · " + d.clicks + " clicks"}
                        style={{
                          height: d.clicks ? Math.max(1, (96 * d.clicks) / max) : 0,
                          marginInline: report.timeline.length < 60 ? 1 : 0,
                        }}
                      />
                    ))}
                  </div>
                  <div className="mt-1 flex justify-between text-xs text-neutral-600">
                    <time>{from}</time>
                    {to !== from && <time>{to}</time>}
                  </div>
                  <details className="mt-2">
                    <summary className="cursor-pointer text-[#1f4cdb] hover:underline">
                      Daily totals
                    </summary>
                    <ul className="mt-2 max-h-40 overflow-auto text-sm tabular-nums">
                      {report.timeline.map((d) => (
                        <li key={d.date}>
                          {d.date} · {d.clicks} clicks
                        </li>
                      ))}
                    </ul>
                  </details>
                </>
              ) : (
                <p className="mb-3 font-semibold">
                  No recorded clicks in this period. Add or open a campaign link, then refresh.
                </p>
              )}
              <p className="mt-3 text-sm text-neutral-600">
                Dates select clicks in UTC, including both days.
                {shown.length > 0 &&
                  ` Each rate counts distinct clicks with at least one confirmed outcome within ${windowDays} days, divided by clicks enabled for that outcome. Event counts include separate confirmations from the same click.`}{" "}
                Recent results can still change.
              </p>
            </>
          )
        )}
      </section>
      {report && !query.error && report.total.clicks > 0 && (
        <>
          <Comparison report={report} links={links} shown={shown} />
          <div className="grid gap-4 lg:grid-cols-3">
            <BreakdownCard title="Countries" items={report.countries} />
            <BreakdownCard title="Devices" items={report.devices} />
            <BreakdownCard title="Browser referrers" items={report.referrers} />
          </div>
        </>
      )}
    </>
  );
}

const outcomeColumns = {
  registrations: [
    { label: "Registrations", rate: false },
    { label: "Reg. rate", rate: true },
  ],
  enquiries: [
    { label: "Enquiries", rate: false },
    { label: "Enquiry rate", rate: true },
  ],
};

function Comparison({
  report,
  links,
  shown,
}: {
  report: Report;
  links: CampaignLink[];
  shown: (typeof outcomes)[number][];
}) {
  const [dimension, setDimension] = useState<keyof typeof dimensions>("channel");
  const [sort, setSort] = useState({ index: 1, asc: false });
  const names = new Map(links.map((link) => [link.id, link.shortUrl]));
  const columns = [
    { label: "Name", rate: false },
    { label: "Clicks", rate: false },
    ...shown.flatMap((key) => outcomeColumns[key]),
  ];
  const rows = report[dimension]
    .map((row) => {
      const name = dimension === "urlId" ? (names.get(row.name) ?? row.name) : row.name;
      return {
        id: row.name,
        cells: [
          name,
          row.clicks,
          ...shown.flatMap((key) => {
            const metric = row[key];
            return [metric.eligible ? metric.events : null, rate(metric)];
          }),
        ],
      };
    })
    .sort((a, b) => {
      const x = a.cells[sort.index],
        y = b.cells[sort.index];
      if (x === y) return 0;
      if (x === null) return 1;
      if (y === null) return -1;
      return (sort.asc ? 1 : -1) * (x < y ? -1 : 1);
    });
  return (
    <section className={panel}>
      <CampaignSelect
        label="Compare by"
        className="flex flex-wrap items-center gap-2 font-bold"
        value={dimension}
        onChange={(value) => setDimension(value as keyof typeof dimensions)}
        options={Object.entries(dimensions)}
      />
      <p className="my-3 text-neutral-600">
        Labels reflect assignments at click time. Browser referrers are separate.
        {shown.length > 0 && " A dash means no eligible clicks."}
      </p>
      <div className="overflow-x-auto" tabIndex={0} aria-label="Scrollable campaign comparison">
        <table className="w-full text-right tabular-nums">
          <caption className="sr-only">Performance by {dimensions[dimension]}</caption>
          <thead className="bg-neutral-50">
            <tr>
              {columns.map((col, i) => (
                <th
                  key={col.label}
                  scope="col"
                  className="whitespace-nowrap first:text-left"
                  aria-sort={sort.index === i ? (sort.asc ? "ascending" : "descending") : "none"}
                >
                  <button
                    className="p-3 hover:text-[#1f4cdb] focus-visible:outline-offset-[-3px]"
                    onClick={() => setSort({ index: i, asc: i === sort.index ? !sort.asc : i === 0 })}
                  >
                    {i === 0 ? dimensions[dimension] : col.label}
                    {sort.index === i ? (sort.asc ? " ↑" : " ↓") : ""}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr className="border-t border-neutral-200" key={row.id}>
                <th
                  scope="row"
                  className="max-w-64 break-words p-3 text-left font-semibold [overflow-wrap:anywhere]"
                >
                  {row.cells[0]}
                </th>
                {row.cells.slice(1).map((value, i) => (
                  <td key={columns[i + 1].label} className="p-3">
                    {value === null
                      ? "—"
                      : columns[i + 1].rate
                        ? percent(Number(value))
                        : value.toLocaleString()}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

const BAR_HEIGHTS = [35, 60, 45, 80, 55, 90, 40, 70, 50, 65, 30, 75, 45, 85];

/** Placeholder for the report's totals and daily chart. */
export function ReportSkeleton() {
  return (
    <SkeletonGroup label="Loading report">
      <div className="my-6 grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-9 w-20" />
            <Skeleton className="h-3.5 w-40" />
          </div>
        ))}
      </div>
      <Skeleton className="h-4 w-24" />
      <div className="mt-4 flex h-24 items-end justify-around gap-1 border-b border-neutral-200">
        {BAR_HEIGHTS.map((h, i) => (
          <Skeleton key={i} className="max-w-10 flex-1 rounded-b-none rounded-t-sm" style={{ height: h + "%" }} />
        ))}
      </div>
    </SkeletonGroup>
  );
}
