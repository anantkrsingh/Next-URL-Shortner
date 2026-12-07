"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { premiumFetch } from "@/lib/premiumApi";
import { queryKeys } from "@/lib/queryKeys";

export type BreakdownItem = { name: string; count: number };

export type AnalyticsOverview = {
  periodDays: number;
  totalLinks: number;
  smsLinks: number;
  totalClicks: number;
  periodClicks: number;
  topLinks: Array<{
    id: string;
    shortCode: string;
    customAlias: string | null;
    prefix: string | null;
    originalUrl: string;
    clicks: number;
    createdAt: string;
  }>;
  timeline: Array<{ date: string; clicks: number }>;
  countries: BreakdownItem[];
  devices: BreakdownItem[];
  os: BreakdownItem[];
  browsers: BreakdownItem[];
  referrers: BreakdownItem[];
};

export type UrlAnalytics = {
  periodDays: number;
  url: {
    id: string;
    shortCode: string;
    customAlias: string | null;
    prefix: string | null;
    originalUrl: string;
    totalClicks: number;
    createdAt: string;
  };
  periodClicks: number;
  timeline: Array<{ date: string; clicks: number }>;
  countries: BreakdownItem[];
  devices: BreakdownItem[];
  os: BreakdownItem[];
  browsers: BreakdownItem[];
  referrers: BreakdownItem[];
};

export type SmsUrl = {
  id: string;
  prefix: string;
  shortCode: string;
  customAlias: string | null;
  domainId: string | null;
  domainHostname: string | null;
  path: string;
  originalUrl: string;
  clicks: number;
  createdAt: string;
  updatedAt: string;
};

function buildAnalyticsQuery(days: number, from?: string, to?: string): string {
  const params = new URLSearchParams();
  if (from && to) {
    params.set("from", from);
    params.set("to", to);
  } else {
    params.set("days", String(days));
  }
  return params.toString();
}

export function useAnalyticsOverview(
  opts: { days: number; from?: string; to?: string },
  enabled: boolean
) {
  return useQuery({
    queryKey: queryKeys.account.analyticsOverview(opts.days, opts.from, opts.to),
    queryFn: () =>
      premiumFetch<AnalyticsOverview>(
        `/api/analytics/overview?${buildAnalyticsQuery(opts.days, opts.from, opts.to)}`
      ),
    enabled,
  });
}

export function useUrlAnalytics(
  id: string | null,
  opts: { days: number; from?: string; to?: string },
  enabled: boolean
) {
  return useQuery({
    queryKey: queryKeys.account.analyticsUrl(
      id ?? "",
      opts.days,
      opts.from,
      opts.to
    ),
    queryFn: () =>
      premiumFetch<UrlAnalytics>(
        `/api/analytics/urls/${id}?${buildAnalyticsQuery(opts.days, opts.from, opts.to)}`
      ),
    enabled: enabled && !!id,
  });
}

export function useSmsUrls(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.account.smsUrls,
    queryFn: () => premiumFetch<SmsUrl[]>("/api/sms/urls"),
    enabled,
  });
}

export function useCreateSmsUrl() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: {
      originalUrl: string;
      prefix: string;
      customAlias?: string;
      domainId?: string;
    }) =>
      premiumFetch<SmsUrl>("/api/sms/urls", {
        method: "POST",
        body: JSON.stringify(vars),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.account.smsUrls });
      queryClient.invalidateQueries({ queryKey: queryKeys.account.usage });
    },
  });
}

export function useUpdateSmsUrl() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      ...vars
    }: {
      id: string;
      originalUrl?: string;
      prefix?: string;
      customAlias?: string;
      domainId?: string;
    }) =>
      premiumFetch<SmsUrl>(`/api/sms/urls/${id}`, {
        method: "PATCH",
        body: JSON.stringify(vars),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.account.smsUrls });
      queryClient.invalidateQueries({ queryKey: queryKeys.account.usage });
    },
  });
}

export function useDeleteSmsUrl() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      premiumFetch<{ deleted: boolean; id: string }>(`/api/sms/urls/${id}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.account.smsUrls });
      queryClient.invalidateQueries({ queryKey: queryKeys.account.usage });
    },
  });
}
