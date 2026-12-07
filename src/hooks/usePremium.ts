"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { queryKeys } from "@/lib/queryKeys";

export type BreakdownItem = { name: string; count: number };

export type AnalyticsOverview = {
  periodDays: number;
  totalLinks: number;
  prefixedLinks: number;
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

export type PrefixedUrl = {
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
      apiFetch<AnalyticsOverview>(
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
      apiFetch<UrlAnalytics>(
        `/api/analytics/urls/${id}?${buildAnalyticsQuery(opts.days, opts.from, opts.to)}`
      ),
    enabled: enabled && !!id,
  });
}

export function usePrefixedUrls(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.account.prefixedUrls,
    queryFn: () => apiFetch<PrefixedUrl[]>("/api/links/prefix"),
    enabled,
  });
}

export function useCreatePrefixedUrl() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: {
      originalUrl: string;
      prefix: string;
      customAlias?: string;
      domainId?: string;
    }) =>
      apiFetch<PrefixedUrl>("/api/links/prefix", {
        method: "POST",
        body: JSON.stringify(vars),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.account.prefixedUrls });
      queryClient.invalidateQueries({ queryKey: queryKeys.account.usage });
    },
  });
}

export function useUpdatePrefixedUrl() {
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
      apiFetch<PrefixedUrl>(`/api/links/prefix/${id}`, {
        method: "PATCH",
        body: JSON.stringify(vars),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.account.prefixedUrls });
      queryClient.invalidateQueries({ queryKey: queryKeys.account.usage });
    },
  });
}

export function useDeletePrefixedUrl() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ deleted: boolean; id: string }>(`/api/links/prefix/${id}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.account.prefixedUrls });
      queryClient.invalidateQueries({ queryKey: queryKeys.account.usage });
    },
  });
}
