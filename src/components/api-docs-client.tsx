"use client";

import { Button } from "@/components/ui/button";
import { PendingAction } from "@/components/ui/progress-indicator";
import { useState } from "react";
import { createPortal } from "react-dom";
import { useMutation } from "@tanstack/react-query";

interface ApiResponse {
  data?: unknown;
  error?: string;
  status: number;
}

interface Parameter {
  name: string;
  type: string;
  required: boolean;
  description: string;
  example: string;
}

interface EndpointResponse {
  success: Record<string, string | number | null>;
  error: Record<string, string>;
}

export interface Endpoint {
  title: string;
  method: string;
  endpoint: string;
  description: string;
  note?: string;
  successStatus?: number;
  requestExample: Record<string, string>;
  parameters: Parameter[];
  response: EndpointResponse;
}

interface ApiDocsClientProps {
  endpoints: Endpoint[];
}

export function ThemeSwitcher() {
  // Theme switcher removed - using consistent dark theme
  return null;
}

export default function ApiDocsClient({ endpoints }: ApiDocsClientProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedEndpoint, setSelectedEndpoint] = useState<Endpoint | null>(null);
  const [requestBody, setRequestBody] = useState("");

  const testRequestMutation = useMutation({
    mutationFn: async (endpoint: Endpoint): Promise<ApiResponse> => {
      try {
        const options: RequestInit = {
          method: endpoint.method,
          headers: {
            "Content-Type": "application/json",
          },
        };

        if (endpoint.method === "POST" && requestBody) {
          options.body = requestBody;
        }

        const res = await fetch(endpoint.endpoint, options);
        const data = await res.json();

        return {
          data,
          status: res.status,
          error: res.ok ? undefined : data.error || "Request failed",
        };
      } catch (error) {
        // Network errors are rendered the same way as API errors here, so
        // resolve instead of reject.
        return {
          data: null,
          status: 0,
          error: error instanceof Error ? error.message : "Network error",
        };
      }
    },
  });

  const response = testRequestMutation.data ?? null;
  const loading = testRequestMutation.isPending;

  const handleTryInBrowser = (endpoint: Endpoint) => {
    setSelectedEndpoint(endpoint);
    setRequestBody(JSON.stringify(endpoint.requestExample, null, 2));
    testRequestMutation.reset();
    setIsModalOpen(true);
  };

  const handleTestRequest = () => {
    if (!selectedEndpoint) return;
    testRequestMutation.mutate(selectedEndpoint);
  };

  const copyToClipboard = async (text: string) => {
    try {
      // Check if clipboard API is available
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        // Fallback method for older browsers or non-HTTPS environments
        const textArea = document.createElement("textarea");
        textArea.value = text;
        textArea.style.position = "fixed";
        textArea.style.left = "-999999px";
        textArea.style.top = "-999999px";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand("copy");
        document.body.removeChild(textArea);
      }
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  };

  // ... imports

  return (
    <>
      <style jsx global>{`
        .grain-button {
          background-image: url("/grain.png"), linear-gradient(135deg, #3b82f6, #8b5cf6);
          background-size: 100px 100px, 100% 100%;
          background-blend-mode: overlay, normal;
        }
        .grain-button:hover {
          background-image: url("/grain.png"), linear-gradient(135deg, #2563eb, #7c3aed);
        }
      `}</style>

      {/* API Endpoints */}
      <div className="space-y-6 sm:space-y-8">
        {endpoints.map((endpoint, index) => (
          <div key={index} className="overflow-hidden rounded-3xl border border-neutral-200 bg-white shadow-sm">
            <div className="p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8 gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold tracking-wider ${endpoint.method === 'POST'
                      ? 'bg-blue-100 text-blue-700 border border-blue-200'
                      : 'bg-green-100 text-green-700 border border-green-200'
                      }`}>
                      {endpoint.method}
                    </span>
                    <h2 className="text-xl sm:text-2xl font-bold text-neutral-900 tracking-tight">{endpoint.title}</h2>
                  </div>
                  {endpoint.note && (
                    <p className="mb-2 text-sm font-semibold text-blue-800">{endpoint.note}</p>
                  )}
                  <p className="text-neutral-600 text-sm sm:text-base leading-relaxed">{endpoint.description}</p>
                </div>
                <Button onClick={() => handleTryInBrowser(endpoint)} size="sm" className="self-start">
                  Try in Browser
                </Button>
              </div>

              <div className="grid grid-cols-1 gap-8 border-t border-neutral-200 pt-7 lg:grid-cols-2 [&>*]:min-w-0">
                {/* Request Section */}
                <div className="space-y-6">
                  <div>
                    <h3 className="text-sm font-semibold text-neutral-900 uppercase tracking-wider mb-4 flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                      Request Details
                    </h3>

                    <div className="space-y-3">
                      <div className="bg-neutral-50 rounded-xl p-4 border border-neutral-200 hover:border-neutral-300 transition-colors">
                        <span className="text-xs font-medium text-neutral-500 block mb-1">ENDPOINT URL</span>
                        <code className="text-blue-600 font-mono text-sm break-all">
                          https://tinyur.in{endpoint.endpoint}
                        </code>
                      </div>
                    </div>
                  </div>

                  {endpoint.parameters.length > 0 && (
                    <div>
                      <h4 className="text-sm font-semibold text-neutral-900 uppercase tracking-wider mb-4">Parameters</h4>
                      <div className="space-y-3">
                        {endpoint.parameters.map((param: Parameter, paramIndex: number) => (
                          <div key={paramIndex} className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
                            <div className="flex items-start justify-between mb-2">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-sm font-bold text-neutral-900">{param.name}</span>
                                <span className="text-[10px] bg-neutral-200 text-neutral-700 px-2 py-0.5 rounded border border-neutral-300 uppercase tracking-wide">{param.type}</span>
                              </div>
                              {param.required && (
                                <span className="text-[10px] bg-red-100 text-red-700 px-2 py-0.5 rounded border border-red-200 font-medium uppercase tracking-wide">Required</span>
                              )}
                            </div>
                            <p className="text-sm text-neutral-600 leading-relaxed mb-2">{param.description}</p>
                            <div className="break-all rounded border border-neutral-200 bg-white p-2 font-mono text-xs text-neutral-600">
                              Example: {param.example}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {endpoint.method === "POST" && (
                    <div>
                      <h4 className="text-sm font-semibold text-neutral-900 uppercase tracking-wider mb-4">Request Body</h4>
                      <div className="bg-neutral-900 rounded-xl overflow-hidden border border-neutral-300 shadow-inner group">
                        <div className="flex items-center justify-between px-4 py-2 bg-neutral-800 border-b border-neutral-700">
                          <span className="text-xs text-neutral-400 font-mono">JSON</span>
                          <button
                            onClick={() => copyToClipboard(JSON.stringify(endpoint.requestExample, null, 2))}
                            className="text-xs text-neutral-400 hover:text-white transition-colors"
                          >
                            Copy
                          </button>
                        </div>
                        <div className="p-4 overflow-x-auto">
                          <pre className="text-xs sm:text-sm text-blue-300 font-mono">
                            <code>{JSON.stringify(endpoint.requestExample, null, 2)}</code>
                          </pre>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Response Section */}
                <div>
                  <h3 className="text-sm font-semibold text-neutral-900 uppercase tracking-wider mb-4 flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
                    Response Details
                  </h3>

                  <div className="space-y-6">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold text-green-600 uppercase tracking-wide">Success ({endpoint.successStatus ?? 200})</span>
                      </div>
                      <div className="bg-neutral-900 rounded-xl overflow-hidden border border-neutral-300 shadow-inner group">
                        <div className="flex items-center justify-between px-4 py-2 bg-neutral-800 border-b border-neutral-700">
                          <span className="text-xs text-neutral-400 font-mono">JSON</span>
                          <button
                            onClick={() => copyToClipboard(JSON.stringify(endpoint.response.success, null, 2))}
                            className="text-xs text-neutral-400 hover:text-white transition-colors"
                          >
                            Copy
                          </button>
                        </div>
                        <div className="p-4 overflow-x-auto">
                          <pre className="text-xs sm:text-sm text-green-300 font-mono">
                            <code>{JSON.stringify(endpoint.response.success, null, 2)}</code>
                          </pre>
                        </div>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold text-red-600 uppercase tracking-wide">Error</span>
                      </div>
                      <div className="bg-neutral-900 rounded-xl overflow-hidden border border-neutral-300 shadow-inner group">
                        <div className="flex items-center justify-between px-4 py-2 bg-neutral-800 border-b border-neutral-700">
                          <span className="text-xs text-neutral-400 font-mono">JSON</span>
                          <button
                            onClick={() => copyToClipboard(JSON.stringify(endpoint.response.error, null, 2))}
                            className="text-xs text-neutral-400 hover:text-white transition-colors"
                          >
                            Copy
                          </button>
                        </div>
                        <div className="p-4 overflow-x-auto">
                          <pre className="text-xs sm:text-sm text-red-300 font-mono">
                            <code>{JSON.stringify(endpoint.response.error, null, 2)}</code>
                          </pre>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Modal */}
      {isModalOpen &&
        typeof document !== "undefined" &&
        createPortal(
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/20 backdrop-blur-[2px] sm:justify-end">
          <div className="flex h-full w-full max-w-2xl flex-col border-l border-neutral-200 bg-white text-neutral-950 shadow-2xl animate-in slide-in-from-right duration-300">
            <div className="p-6 border-b border-neutral-200 flex items-center justify-between bg-neutral-50">
              <h2 className="text-xl font-bold text-neutral-950">Test API Endpoint</h2>
              <button
                type="button"
                aria-label="Close endpoint tester"
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg p-2 text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-950"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-8">
              <div>
                <label className="block text-xs font-bold text-neutral-600 uppercase tracking-wider mb-2">
                  Target Endpoint
                </label>
                <div className="flex items-center gap-2 min-w-0 break-all rounded-lg border border-neutral-200 bg-neutral-50 p-3 font-mono text-sm text-neutral-950">
                  <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${selectedEndpoint?.method === 'POST' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'
                    }`}>
                    {selectedEndpoint?.method}
                  </span>
                  <span>https://tinyur.in{selectedEndpoint?.endpoint}</span>
                </div>
              </div>

              {selectedEndpoint?.method === "POST" && (
                <div>
                  <label htmlFor="api-test-request-body" className="block text-xs font-bold text-neutral-600 uppercase tracking-wider mb-2">
                    Request Body
                  </label>
                  <textarea
                    id="api-test-request-body"
                    value={requestBody}
                    onChange={(e) => setRequestBody(e.target.value)}
                    rows={8}
                    className="w-full light-input p-4 font-mono text-sm"
                    placeholder="{ ... }"
                  />
                </div>
              )}

              <button
                onClick={handleTestRequest}
                disabled={loading}
                className="glass-btn w-full px-4 py-3 font-semibold"
              >
                <PendingAction pending={loading} label="Sending request">Send Request</PendingAction>
              </button>

              {response && (
                <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">
                  <label className="text-xs font-bold text-neutral-600 uppercase tracking-wider mb-2 flex justify-between items-center">
                    <span>Response</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${response.status >= 200 && response.status < 300
                      ? 'bg-green-500/10 text-green-400'
                      : 'bg-red-500/10 text-red-400'
                      }`}>
                      STATUS: {response.status}
                    </span>
                  </label>
                  <div className="bg-[#0a0a0a] rounded-xl border border-white/10 shadow-inner overflow-hidden">
                    <div className="flex items-center justify-end px-3 py-1.5 bg-white/[0.03] border-b border-white/5">
                      <button
                        onClick={() => copyToClipboard(JSON.stringify(response, null, 2))}
                        className="text-xs text-white/60 hover:text-white transition-colors"
                      >
                        Copy JSON
                      </button>
                    </div>
                    <pre className="p-4 overflow-x-auto text-xs sm:text-sm font-mono text-neutral-300">
                      <code>{JSON.stringify(response, null, 2)}</code>
                    </pre>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
