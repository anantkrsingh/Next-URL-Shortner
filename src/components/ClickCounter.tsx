"use client";

import { useState } from "react";
import { PendingAction } from "@/components/ui/progress-indicator";
import { useClickCount } from "@/hooks/useClickCount";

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

export default function ClickCounter() {
  const [input, setInput] = useState("");
  const [validationError, setValidationError] = useState("");
  const clickCountMutation = useClickCount();

  const clickData = clickCountMutation.data ?? null;
  const loading = clickCountMutation.isPending;
  const error =
    validationError ||
    (clickCountMutation.error instanceof Error ? clickCountMutation.error.message : "");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError("");

    const shortCode = extractShortCode(input);
    if (!shortCode) {
      setValidationError("Please enter a valid short code or URL");
      return;
    }
    clickCountMutation.mutate(shortCode);
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-neutral-950 mb-3 text-center">
        Check Click Count
      </h1>
      <p className="text-neutral-600 text-center mb-8 text-base sm:text-lg">
        Track how many times your shortened link has been clicked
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
              <PendingAction pending={loading} label="Checking clicks">Check</PendingAction>
            </button>
          </div>
        </form>

        {clickData && (
          <div className="mt-6 space-y-4">
            <div className="border border-neutral-200 bg-neutral-50 rounded-xl p-4">
              <div className="text-center">
                <div className="mb-2 text-5xl font-bold text-neutral-950">
                  {clickData.clicks}
                </div>
                <div className="mb-4 text-sm text-neutral-600">
                  Total Clicks
                </div>
              </div>
            </div>
            
            <div className="border border-neutral-200 bg-neutral-50 space-y-2 rounded-xl p-4">
              <div>
                <span className="text-sm text-neutral-600">Short Code:</span>
                <div className="break-all font-mono text-neutral-950">
                  {clickData.shortCode}
                </div>
              </div>
              <div>
                <span className="text-sm text-neutral-600">Original URL:</span>
                <a
                  href={clickData.originalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 block break-all text-blue-700 underline hover:text-blue-900"
                >
                  {clickData.originalUrl}
                </a>
              </div>
              <div>
                <span className="text-sm text-neutral-600">Created:</span>
                <div className="text-neutral-950">
                  {new Date(clickData.createdAt).toLocaleDateString("en-US", {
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
        Enter a short code or full URL to check how many times the shortened link has been clicked.
      </p>
    </div>
  );
}

