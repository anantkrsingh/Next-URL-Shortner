import Link from "next/link";
import Short from "@/components/short";
import { Metadata } from "next";
import HomeSections from "@/components/home/sections";
import RecentLinksSection from "@/components/RecentLinksSection";
import HeroDoodles from "@/components/home/HeroDoodles";
const title = "Free URL Shortener | TinyUR";
const description =
  "Shorten long URLs for free with TinyUR. Create custom short links, track clicks, and download QR codes for campaigns, events, and everyday sharing.";
const shareImage = {
  url: "/share/url-shortener.jpg",
  width: 1200,
  height: 630,
  alt: "TinyUR’s URL shortener with an example link entered in the form",
};

export const metadata: Metadata = {
  title,
  description,
  keywords: [
    "free URL shortener",
    "link shortener",
    "shorten URL",
    "custom short links",
    "short link click tracking",
    "short link QR code",
    "TinyUR",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    title,
    description,
    url: "/",
    type: "website",
    siteName: "TinyUR",
    locale: "en_US",
    images: [shareImage],
  },
  twitter: { card: "summary_large_image", title, description, images: [shareImage] },
};

export default function Home() {
  return (
    <>
      <div className="relative flex min-h-svh flex-col items-center justify-center overflow-hidden bg-white px-4 pt-28 pb-16">
        <HeroDoodles />
        <div className="relative z-10 w-full max-w-3xl">
          <Short />
          <p className="mt-3 text-center text-sm text-neutral-600">
            <Link prefetch={false} href="/contact/report" className="font-semibold text-blue-700 underline underline-offset-4 hover:text-blue-900">
              Report a link
            </Link>
          </p>
          <RecentLinksSection />
        </div>
      </div>
      <HomeSections />
    </>
  );
}
