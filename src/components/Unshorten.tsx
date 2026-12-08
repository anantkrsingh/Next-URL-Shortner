"use client";

import { useState } from "react";
import { PendingAction } from "@/components/ui/progress-indicator";
import { FaExternalLinkAlt } from "react-icons/fa";
import { useUnshortenUrl } from "@/hooks/useUnshorten";

function extractShortCode(input: string): string {
  const trimmed = input.trim();
  
  // If it's a URL, extract the short code from the path
  try {
    const url = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    const pathParts = url.pathname.split('/').filter(part => part.length > 0);
    
    // Get the last non-empty part of the path
    if (pathParts.length > 0) {
      return pathParts[pathParts.length - 1];
    }
  } catch {
    // If URL parsing fails, check if it's a path starting with /
    if (trimmed.startsWith('/')) {
      const pathParts = trimmed.split('/').filter(part => part.length > 0);
      if (pathParts.length > 0) {
        return pathParts[pathParts.length - 1];
      }
    }
  }
  
  // If it's not a URL, assume it's already a short code
  return trimmed;
}

export default function Unshorten() {
  const [input, setInput] = useState("");
  const [validationError, setValidationError] = useState("");
  const unshortenMutation = useUnshortenUrl();

  const urlData = unshortenMutation.data ?? null;
  const loading = unshortenMutation.isPending;
  const error =
    validationError ||
    (unshortenMutation.error instanceof Error ? unshortenMutation.error.message : "");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError("");

    const shortCode = extractShortCode(input);
    if (!shortCode) {
      setValidationError("Please enter a valid short code or URL");
      return;
    }
    unshortenMutation.mutate(shortCode);
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-neutral-950 mb-3 text-center">
        Unshorten URL
      </h1>
      <p className="text-neutral-600 text-center mb-8 text-base sm:text-lg">
        Reveal the original destination of shortened links
      </p>
      
      <div className="mt-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Enter short code or URL (e.g., abc123)"
              aria-label="Short code or URL"
              required
              className="light-input min-w-0 flex-1 min-h-[56px] h-[56px] px-4"
            />
            <button
              type="submit"
              disabled={loading}
              className="glass-btn px-5 w-full sm:w-auto sm:min-w-[120px] min-h-[56px] h-[56px] font-semibold disabled:opacity-50"
            >
              <PendingAction pending={loading} label="Unshortening link">Unshorten</PendingAction>
            </button>
          </div>
        </form>

        {urlData && (
          <div className="mt-6 space-y-4">
            <div className="border border-neutral-200 bg-neutral-50 rounded-xl p-4">
              <div className="mb-4 text-center">
                <div className="mb-2 text-sm text-neutral-600">Original URL</div>
                <div className="break-all text-lg font-semibold text-neutral-950">
                  {urlData.originalUrl}
                </div>
              </div>
              <div className="flex justify-center">
                <a
                  href={urlData.originalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="glass-btn inline-flex items-center gap-2 px-4 py-2"
                >
                  <span>Visit URL</span>
                  <FaExternalLinkAlt className="text-sm" />
                </a>
              </div>
            </div>
            
            <div className="border border-neutral-200 bg-neutral-50 space-y-2 rounded-xl p-4">
              <div>
                <span className="text-sm text-neutral-600">Short Code:</span>
                <div className="break-all font-mono text-neutral-950">
                  {urlData.shortCode}
                </div>
              </div>
              <div>
                <span className="text-sm text-neutral-600">Created:</span>
                <div className="text-neutral-950">
                  {new Date(urlData.createdAt).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
            {error}
          </div>
        )}
      </div>
      <p className="mt-6 text-center text-neutral-600 text-sm max-w-xl mx-auto">
        Enter a short code or full URL to see the original destination URL before clicking.
      </p>
    </div>
  );
}




