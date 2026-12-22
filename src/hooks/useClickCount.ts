"use client";

import { useMutation } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { shortLinkLookupUrl, type ShortLinkLookup } from "@/lib/shortLinkInput";

export type ClickCountResponse = {
  shortCode: string;
  clicks: number;
  originalUrl: string;
  createdAt: string;
};

export function useClickCount() {
  return useMutation({
    mutationFn: (lookup: ShortLinkLookup) =>
      apiFetch<ClickCountResponse>(shortLinkLookupUrl("clicks", lookup), { cache: "no-store" }),
  });
}
