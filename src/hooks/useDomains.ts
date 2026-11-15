"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { queryKeys } from "@/lib/queryKeys";

export type DnsRecord = { type: "A" | "CNAME" | "TXT"; name: string; value: string; verified: boolean };

export type CustomDomain = {
  id: string;
  hostname: string;
  isRoot: boolean;
  verified: boolean;
  active: boolean;
  lastCheckedAt: string | null;
  createdAt: string;
  records: DnsRecord[];
};

const POLL_MS = 30_000;

export function useDomains(enabled = true) {
  return useQuery({
    queryKey: queryKeys.account.domains,
    queryFn: () => apiFetch<{ domains: CustomDomain[] }>("/api/account/domains"),
    select: (data) => data.domains,
    enabled,
    refetchInterval: (query) =>
      query.state.data?.domains.some((d) => !d.verified) ? POLL_MS : false,
  });
}

export function useAddDomain() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (hostname: string) =>
      apiFetch<{ domain: CustomDomain }>("/api/account/domains", {
        method: "POST",
        body: JSON.stringify({ hostname }),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.account.domains }),
  });
}

export function useVerifyDomain() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ domain: CustomDomain }>(`/api/account/domains/${id}/verify`, { method: "POST" }),
    onSuccess: ({ domain }) =>
      queryClient.setQueryData<{ domains: CustomDomain[] }>(queryKeys.account.domains, (old) =>
        old && { domains: old.domains.map((d) => (d.id === domain.id ? domain : d)) }
      ),
  });
}

export function useRemoveDomain() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ ok: true }>(`/api/account/domains/${id}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.account.domains }),
  });
}
