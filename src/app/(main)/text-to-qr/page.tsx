import type { Metadata } from "next";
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
    </section>
  );
}
