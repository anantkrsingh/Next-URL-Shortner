"use client";

import { type FormEvent, useRef, useState } from "react";
import QRCode from "qrcode";
import { FiDownload, FiExternalLink } from "react-icons/fi";
import { Button } from "@/components/ui/button";
import { PendingAction } from "@/components/ui/progress-indicator";
import { useShortenUrl } from "@/hooks/useShorten";
import { MAX_QR_INPUT_LENGTH, parseQrInput } from "@/lib/qrInput";

type QrResult = { png: string; shortUrl?: string };

export default function TextToQr() {
  const [input, setInput] = useState("");
  const [result, setResult] = useState<QrResult | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState("");
  const inFlight = useRef(false);
  const shorten = useShortenUrl();

  async function generate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (inFlight.current) return;
    setResult(null);
    setError("");
    const parsed = parseQrInput(input);
    if (parsed.kind === "error") {
      setError(parsed.message);
      return;
    }

    inFlight.current = true;
    try {
      let shortUrl: string | undefined;
      if (parsed.kind === "url") {
        setPending("Shortening link");
        try {
          const link = await shorten.mutateAsync({ url: parsed.value });
          if (!link?.shortUrl || parseQrInput(link.shortUrl).kind !== "url" ||
              !/^https?:\/\//i.test(link.shortUrl)) {
            throw new Error("TinyUR didn’t return a valid short link.");
          }
          shortUrl = link.shortUrl;
        } catch (err) {
          const message = err instanceof Error ? err.message : "";
          setError(`Couldn’t shorten this link. ${message || "Please try again."}`);
          return;
        }
      }

      setPending("Generating QR code");
      try {
        const png = await QRCode.toDataURL(shortUrl ?? parsed.value, {
          width: 768,
          margin: 4,
          errorCorrectionLevel: "M",
        });
        setResult({ png, shortUrl });
      } catch {
        setError("Couldn’t create the QR code. Try again with a shorter input.");
      }
    } finally {
      inFlight.current = false;
      setPending("");
    }
  }

  return (
    <div className="mx-auto grid max-w-4xl items-stretch gap-4 md:grid-cols-[1.3fr_1fr]">
      <form onSubmit={generate} className="space-y-4 rounded-3xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="space-y-2">
          <label htmlFor="qr-input" className="block text-base font-semibold text-neutral-950">Enter text or a URL</label>
          <textarea
            id="qr-input"
            rows={6}
            maxLength={MAX_QR_INPUT_LENGTH}
            disabled={Boolean(pending)}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              setError("");
              setResult(null);
            }}
            aria-describedby={error ? "qr-help qr-error" : "qr-help"}
            aria-invalid={Boolean(error)}
            placeholder={"Welcome to our event!\nhttps://example.com/registration"}
            className="block w-full resize-y rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-base text-neutral-950 placeholder:text-neutral-500 focus-visible:border-blue-600 focus-visible:outline-2 focus-visible:outline-blue-600 disabled:opacity-60"
          />
          <p id="qr-help" className="text-sm leading-relaxed text-neutral-600">
            Plain text stays in your browser. For a web link, TinyUR saves the destination to create its short link.
          </p>
        </div>
        {error && <p id="qr-error" role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
        <Button type="submit" disabled={Boolean(pending)} className="min-h-12 w-full">
          <PendingAction pending={Boolean(pending)} label={pending || "Generating QR code"}>Generate QR code</PendingAction>
        </Button>
      </form>

      <section aria-label="QR code preview" className="flex min-h-64 min-w-0 flex-col items-center justify-center rounded-3xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-7">
        {!result ? (
          <div className="text-center" role="status">
            <span className="text-sm font-semibold text-neutral-950">{pending || "Your QR code will appear here"}</span>
            {!pending && <p className="mt-2 text-sm text-neutral-500">Download it as a PNG when it’s ready.</p>}
          </div>
        ) : (
          <>
            <div role="status" className="text-sm font-semibold text-neutral-950">Your QR code is ready</div>
            {/* Local data URL generated in this browser; Next image optimization is not needed. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={result.png} width={224} height={224} className="mt-2 h-auto max-w-full" alt="Generated QR code" />
            {result.shortUrl ? (
              <a href={result.shortUrl} target="_blank" rel="noopener noreferrer" className="mb-4 inline-flex max-w-full items-center gap-1.5 text-sm font-semibold text-blue-700 hover:underline">
                <span className="min-w-0 break-all">{result.shortUrl}</span>
                <FiExternalLink className="size-3.5 shrink-0" aria-hidden />
              </a>
            ) : <p className="mb-4 text-sm text-neutral-600">Scan to read the text</p>}
            <Button variant="outline" asChild>
              <a href={result.png} download="tinyur-qr-code.png">
                <FiDownload className="size-4" aria-hidden /> Download PNG
              </a>
            </Button>
          </>
        )}
      </section>
    </div>
  );
}
