import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import type { ReactNode } from "react";
import { FiArrowLeft, FiArrowRight } from "react-icons/fi";

export const campaignGuides = {
  events: {
    href: "/blogs/branded-links-for-event-registration",
    title: "Branded Links for Event Registration",
    description: "Track clicks from organizer email, exhibitor invites, and printed QR codes without changing your registration form.",
    readTime: "4 min read",
    category: "Event marketing",
  },
  whatsapp: {
    href: "/blogs/branded-links-for-whatsapp-campaigns",
    title: "How to Track WhatsApp Campaigns With Branded Links",
    description: "Set up separate links for one campaign and tell link clicks apart from bookings or sales.",
    readTime: "4 min read",
    category: "Campaign tracking",
  },
} as const;

type Guide = (typeof campaignGuides)[keyof typeof campaignGuides];

export function guideMetadata(guide: Guide): Metadata {
  const title = `${guide.title} | TinyUR`;
  const url = `https://tinyur.in${guide.href}`;
  return {
    title,
    description: guide.description,
    alternates: { canonical: url },
    openGraph: { title, description: guide.description, type: "article", url },
  };
}

export function GuideArticle({
  guide,
  related,
  children,
}: {
  guide: Guide;
  related: Guide;
  children: ReactNode;
}) {
  return (
    <article className="blog-article">
      <header>
        <Link prefetch={false} href="/blogs" className="mb-6 inline-flex items-center gap-2 text-sm font-bold">
          <FiArrowLeft aria-hidden="true" /> All guides
        </Link>
        <div className="mb-4 flex flex-wrap items-center gap-3 text-sm text-slate-600">
          <span className="rounded-full bg-blue-100 px-3 py-1 font-bold text-blue-900">{guide.category}</span>
          <span>{guide.readTime}</span>
        </div>
        <h1>{guide.title}</h1>
        <p>{guide.description}</p>
      </header>
      {children}
      <aside aria-label="Branded link plans" className="mt-10 rounded-3xl border border-blue-200 bg-blue-50 p-6 sm:p-8">
        <h2 className="mb-3 text-2xl font-bold">Try it on one campaign</h2>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <Link prefetch={false} href="/pricing" className="blog-cta-button inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold">
            Compare branded-link plans <FiArrowRight aria-hidden="true" />
          </Link>
          <Link prefetch={false} href="/contact" className="text-sm font-bold underline underline-offset-4">Ask about campaign setup</Link>
        </div>
      </aside>
      <aside aria-label="Related guide" className="mt-8 border-t border-slate-200 pt-6">
        <p className="text-sm font-bold text-slate-600">Read next</p>
        <Link prefetch={false} href={related.href} className="font-bold underline underline-offset-4">{related.title}</Link>
      </aside>
    </article>
  );
}

export function ShortenerWalkthrough() {
  return (
    <figure className="my-6 overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <Image
        src="/share/url-shortener.jpg"
        width={1200}
        height={630}
        sizes="(max-width: 768px) 100vw, 768px"
        alt="TinyUR URL shortener with a field for the original URL and an optional custom alias"
        className="h-auto w-full"
      />
      <figcaption className="px-5 pb-4 pt-3 text-sm text-slate-600">
        The TinyUR shortener: paste a tagged destination, optionally choose an alias, then shorten the URL.
        Choose your verified domain in the branded-link workflow if you use one.
      </figcaption>
    </figure>
  );
}
