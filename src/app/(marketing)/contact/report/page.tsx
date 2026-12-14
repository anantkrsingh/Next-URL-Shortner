import type { Metadata } from "next";
import Link from "next/link";
import ContactForm from "@/components/ContactForm";

const title = "Report a Link | TinyUR";
const description = "Report phishing, scams, malware, or other abuse involving a TinyUR short link.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "https://tinyur.in/contact/report" },
};

export default function ReportLinkPage() {
  return (
    <div className="min-h-screen bg-neutral-50 px-4 pb-16 pt-28 text-neutral-950 sm:px-8 sm:pb-24">
      <div className="mx-auto max-w-5xl">
        <Link prefetch={false} href="/contact" className="mb-6 inline-block text-sm font-semibold text-blue-800 underline-offset-4 hover:underline">
          ← Back to Contact
        </Link>
        <header className="mb-8 max-w-2xl">
          <p className="mb-3 inline-block rounded-full bg-blue-100 px-3 py-1 text-sm font-bold text-blue-900">Link safety</p>
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Report a link</h1>
          <p className="mt-4 text-lg leading-relaxed text-neutral-700">
            Report phishing, scams, malware, or other abuse involving a TinyUR short link. We review reports before taking action.
          </p>
        </header>

        <div className="grid items-start gap-6 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <section className="rounded-3xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-8" aria-labelledby="report-heading">
            <h2 id="report-heading" className="mb-2 text-xl font-bold">Tell us about the link</h2>
            <p className="mb-6 text-sm leading-relaxed text-neutral-700">All fields are required. We’ll use your email if we need more information.</p>
            <ContactForm mode="url-removal" />
          </section>
          <aside className="rounded-3xl border border-blue-200 bg-blue-50 p-5 sm:p-6" aria-labelledby="report-tips">
            <h2 id="report-tips" className="mb-3 text-lg font-bold">Before you submit</h2>
            <ul className="list-disc space-y-3 pl-5 text-sm leading-relaxed text-neutral-700">
              <li>Copy the full short link, not the site it redirects to. You don’t need to open a suspicious link to report it.</li>
              <li>Use this page for tinyur.in links or custom-domain links created with TinyUR.</li>
              <li>Don’t include passwords, payment details, or private documents.</li>
            </ul>
            <p className="mt-5 text-sm leading-relaxed text-neutral-700">
              Can’t use the form? Email <a href="mailto:contact@tinyur.in?subject=TinyUR%20link%20report" className="font-semibold text-blue-800 underline underline-offset-4">contact@tinyur.in</a> with the short link and reason.
            </p>
          </aside>
        </div>
      </div>
    </div>
  );
}
