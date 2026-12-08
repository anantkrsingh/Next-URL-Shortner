import Unshorten from "@/components/Unshorten";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Unshorten URL | Tinyur URL Shortener",
  description:
    "Unshorten URLs to see the original destination. Enter a short code or shortened URL to reveal where it redirects to.",
  keywords: [
    "unshorten URL",
    "URL expander",
    "reveal URL",
    "original URL",
    "short URL decoder",
    "Tinyur unshorten",
  ],
};

export default function UnshortenPage() {
  return (
    <div className="flex min-h-[78vh] items-center justify-center bg-neutral-50 px-4 pt-28 pb-16">
      <div className="w-full max-w-3xl rounded-3xl border border-neutral-200 bg-white p-6 text-neutral-950 shadow-sm sm:p-10">
        <Unshorten />
      </div>
    </div>
  );
}
