"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import QRCode from "qrcode";
import { FaQrcode } from "react-icons/fa6";
import { FiCheck, FiCopy, FiCornerDownRight, FiDownload, FiExternalLink } from "react-icons/fi";
import { Button } from "@/components/ui/button";
import type { ShortUrlResponse } from "@/hooks/useShorten";

export default function ShortUrlResultCard({ result }: { result: ShortUrlResponse }) {
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">("idle");
  const copied = copyStatus === "copied";
  const [showQr, setShowQr] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  // Generate the QR code once per link, client-side — no third-party QR
  // API call, so the destination URL never leaves the browser.
  useEffect(() => {
    let cancelled = false;

    QRCode.toDataURL(result.shortUrl, {
      width: 320,
      margin: 1,
      color: { dark: "#0b1220", light: "#ffffff" },
    })
      .then((dataUrl) => {
        if (!cancelled) setQrDataUrl(dataUrl);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl(null);
      });

    return () => {
      cancelled = true;
    };
  }, [result.shortUrl]);

  const copyToClipboard = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(result.shortUrl);
      } else {
        const textArea = document.createElement("textarea");
        textArea.value = result.shortUrl;
        textArea.style.position = "fixed";
        textArea.style.left = "-999999px";
        textArea.style.top = "-999999px";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand("copy");
        document.body.removeChild(textArea);
      }
      setCopyStatus("copied");
    } catch (err) {
      console.error("Failed to copy:", err);
      setCopyStatus("failed");
    }
    setTimeout(() => setCopyStatus("idle"), 2000);
  };

  const downloadQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement("a");
    link.href = qrDataUrl;
    link.download = `${result.shortCode}-qr.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const displayUrl = result.shortUrl.replace(/^https?:\/\//, "");

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-50/60"
    >
      <div className="space-y-3 p-4">
        <div className="flex items-center gap-2 text-sm font-medium text-emerald-700">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-100">
            <FiCheck className="h-3 w-3" aria-hidden />
          </span>
          Your short link is ready
        </div>

        {/* Short URL + inline copy */}
        <div className="flex items-center gap-2 rounded-xl border border-neutral-200 bg-white py-1.5 pr-1.5 pl-4 shadow-xs">
          <a
            href={result.shortUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-w-0 flex-1 truncate font-semibold text-[#2c5ff6] hover:underline"
          >
            {displayUrl}
          </a>
          <Button size="sm" onClick={copyToClipboard} className="shrink-0" aria-live="polite">
            {copied ? <FiCheck className="h-4 w-4" aria-hidden /> : <FiCopy className="h-4 w-4" aria-hidden />}
            {copied ? "Copied" : copyStatus === "failed" ? "Copy failed" : "Copy"}
          </Button>
        </div>

        <p className="flex items-center gap-1.5 truncate text-xs text-neutral-500">
          <FiCornerDownRight className="h-3.5 w-3.5 shrink-0" aria-hidden />
          <span className="truncate">{result.originalUrl}</span>
        </p>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowQr((v) => !v)}
            aria-expanded={showQr}
            className={showQr ? "bg-neutral-100" : ""}
          >
            <FaQrcode className="h-3.5 w-3.5" aria-hidden />
            QR code
          </Button>
          <Button variant="outline" size="sm" asChild>
            <a href={result.shortUrl} target="_blank" rel="noopener noreferrer">
              <FiExternalLink className="h-3.5 w-3.5" aria-hidden />
              Open
            </a>
          </Button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {showQr && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
            className="overflow-hidden border-t border-neutral-200 bg-white"
          >
            <div className="flex flex-col items-center gap-4 p-4 sm:flex-row">
              <div className="flex h-32 w-32 shrink-0 items-center justify-center rounded-xl border border-neutral-200 bg-white p-2">
                {qrDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={qrDataUrl} alt={`QR code for ${result.shortUrl}`} className="h-full w-full" />
                ) : (
                  <div className="h-full w-full animate-pulse rounded-lg bg-neutral-100" />
                )}
              </div>
              <div className="text-center sm:text-left">
                <p className="text-sm font-semibold text-neutral-900">Scan to open this link</p>
                <p className="mt-1 text-xs text-neutral-500">Print it, share it, or drop it into a slide.</p>
                <Button variant="outline" size="sm" onClick={downloadQr} disabled={!qrDataUrl} className="mt-3">
                  <FiDownload className="h-3.5 w-3.5" aria-hidden />
                  Download PNG
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
