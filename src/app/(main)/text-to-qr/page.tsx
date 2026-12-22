import type { Metadata } from "next";
import Link from "next/link";
import { FiGrid } from "react-icons/fi";
import TextToQr from "@/components/TextToQr";

const title = "Free Text to QR Code Generator | TinyUR";
const description =
  "Turn text or a URL into a free QR code. TinyUR shortens web links before encoding them, and you can download the finished QR code as a PNG.";
const shareImage = {
  url: "/share/text-to-qr.jpg",
  width: 1200,
  height: 630,
  alt: "TinyUR’s text-to-QR tool showing a demo message and its generated QR code",
};

export const metadata: Metadata = {
  title,
  description,
  keywords: [
    "text to QR code",
    "free QR code generator",
    "URL to QR code",
    "QR code PNG",
    "short link QR code",
    "TinyUR",
  ],
  alternates: { canonical: "/text-to-qr" },
  openGraph: {
    title,
    description,
    url: "/text-to-qr",
    type: "website",
    siteName: "TinyUR",
    locale: "en_US",
    images: [shareImage],
  },
  twitter: { card: "summary_large_image", title, description, images: [shareImage] },
};

export default function TextToQrPage() {
  return (
    <section className="min-h-[78vh] bg-neutral-50 px-4 pt-28 pb-16 sm:pt-32">
      <header className="mx-auto mb-8 max-w-2xl text-center">
        <span className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl border border-blue-100 bg-blue-50 text-blue-700">
          <FiGrid className="size-5" aria-hidden />
        </span>
        <h1 className="text-4xl font-bold tracking-tight text-neutral-950 sm:text-5xl">Text to QR code</h1>
        <p className="mt-3 text-base leading-relaxed text-neutral-600 sm:text-lg">
          Make a QR code from a note, message, or web link. TinyUR shortens web links before putting them in the code.
        </p>
      </header>
      <TextToQr />

      <div className="mx-auto mt-12 max-w-4xl space-y-8 text-neutral-800">
        <section aria-labelledby="make-qr" className="rounded-3xl border border-neutral-200 bg-white p-5 sm:p-7">
          <h2 id="make-qr" className="text-2xl font-bold text-neutral-950">How to turn text or a URL into a QR code</h2>
          <ol className="mt-4 list-decimal space-y-2 pl-5">
            <li>Enter a short note, such as “Check in at the front desk,” or paste a complete web address.</li>
            <li>Select <strong>Generate QR code</strong>. For a URL, the tool creates a TinyUR short link first.</li>
            <li>Download the PNG and scan it with your phone before you share or print it.</li>
          </ol>
        </section>

        <section aria-labelledby="qr-examples" className="grid gap-4 sm:grid-cols-2">
          <h2 id="qr-examples" className="text-2xl font-bold text-neutral-950 sm:col-span-2">What will someone see when they scan it?</h2>
          <div className="rounded-2xl border border-neutral-200 bg-white p-5">
            <h3 className="font-bold text-neutral-950">Plain text</h3>
            <p className="mt-2">A scanner can display your message without opening a website. TinyUR does not send that message to its server. Anyone who can see the code can read it, so leave out passwords and private details.</p>
          </div>
          <div className="rounded-2xl border border-neutral-200 bg-white p-5">
            <h3 className="font-bold text-neutral-950">A web link</h3>
            <p className="mt-2">The scan shows a TinyUR link that opens your destination. The <Link className="font-semibold text-blue-700 underline underline-offset-4" href="/click-counter">URL click counter</Link> counts visits to the short link, not every camera scan or registration.</p>
          </div>
        </section>

        <section aria-labelledby="qr-print" className="rounded-3xl border border-neutral-200 bg-white p-5 sm:p-7">
          <h2 id="qr-print" className="text-2xl font-bold text-neutral-950">Making a QR code for a poster?</h2>
          <p className="mt-3">Leave the white border intact and test the code at its printed size. If the QR must show your own domain, generate it from an existing branded link’s QR button instead of pasting that link into this tool. This tool would shorten it again on TinyUR.</p>
          <p className="mt-3">See the <Link className="font-semibold text-blue-700 underline underline-offset-4" href="/blogs/qr-codes-vs-short-links">QR code and short link guide</Link> or the <Link className="font-semibold text-blue-700 underline underline-offset-4" href="/blogs/branded-links-for-event-registration">event registration walkthrough</Link>.</p>
        </section>
      </div>
    </section>
  );
}
