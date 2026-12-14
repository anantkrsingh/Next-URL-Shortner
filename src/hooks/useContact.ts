"use client";

import { useMutation } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import type { ContactSubmission } from "@/lib/removalRequest";

export function useSendContactMessage() {
  return useMutation({
    mutationFn: (vars: ContactSubmission) =>
      apiFetch<{ ok: true }>("/api/contact", {
        method: "POST",
        body: JSON.stringify(vars),
      }),
  });
}
