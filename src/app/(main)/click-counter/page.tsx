import ClickCounter from "@/components/ClickCounter";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Click Counter | Tinyur URL Shortener",
  description:
    "Check the number of clicks on your shortened URLs. Enter a short code to see how many times your link has been clicked.",
  keywords: [
    "click counter",
    "URL analytics",
    "link clicks",
    "short URL stats",
    "Tinyur click counter",
  ],
};

export default function ClickCounterPage() {
  return (
    <div className="flex min-h-[78vh] items-center justify-center bg-neutral-50 px-4 pt-28 pb-16">
      <div className="w-full max-w-3xl rounded-3xl border border-neutral-200 bg-white p-6 text-neutral-950 shadow-sm sm:p-10">
        <ClickCounter />
      </div>
    </div>
  );
}
