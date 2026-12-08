import type { Metadata } from "next";
import Link from "next/link";
import { FiArrowRight, FiClock } from "react-icons/fi";

export const metadata: Metadata = {
  title: "Blogs | Tinyur",
  description:
    "Explore technical articles from Tinyur covering web development, security, databases, and more.",
  alternates: {
    canonical: "https://tinyur.in/blogs",
  },
  openGraph: {
    title: "Blogs | Tinyur",
    description:
      "Explore technical articles from Tinyur covering web development, security, databases, and more.",
    url: "https://tinyur.in/blogs",
    type: "article",
  },
  twitter: {
    card: "summary",
    title: "Blogs | Tinyur",
    description:
      "Explore technical articles from Tinyur covering web development, security, databases, and more.",
  },
};

export default function BlogsPage() {
  const blogs = [
    {
      href: "/blogs/how-url-shortners-work",
      title: "How URL Shorteners Work",
      description: "A deep dive into the mechanics of shortening, redirecting, tracking, and the infrastructure behind reliable short links.",
      readTime: "~10 min read",
      category: "URL Shortening",
    },
    {
      href: "/blogs/branded-links-guide",
      title: "What Are Branded Links?",
      description: "Learn how branded short links boost trust, increase click-through rates, and strengthen your brand identity in every share.",
      readTime: "~8 min read",
      category: "URL Shortening",
    },
    {
      href: "/blogs/url-shortening-best-practices",
      title: "URL Shortening Best Practices",
      description: "Essential strategies for creating effective short links: security, analytics, custom domains, and link management at scale.",
      readTime: "~9 min read",
      category: "URL Shortening",
    },
    {
      href: "/blogs/short-links-for-social-media",
      title: "Short Links for WhatsApp, Instagram, SMS, and Email",
      description: "How each platform treats links — clickability, previews, character limits — and how to share short links well on every channel.",
      readTime: "~9 min read",
      category: "URL Shortening",
    },
    {
      href: "/blogs/measuring-link-clicks",
      title: "How to Measure Link Clicks and Know What They Mean",
      description: "What click counts measure, why they differ from analytics, and how to compare channels with one short link per placement.",
      readTime: "~9 min read",
      category: "URL Shortening",
    },
    {
      href: "/blogs/custom-alias-guide",
      title: "How to Choose a Custom Short Link Alias",
      description: "Naming patterns, character rules, and common mistakes for short link aliases people can read, say, and trust.",
      readTime: "~8 min read",
      category: "URL Shortening",
    },
    {
      href: "/blogs/white-hat-seo-vs-black-hat-seo",
      title: "White Hat SEO vs Black Hat SEO",
      description: "Tactics on both sides, what penalties look like, and how short links and redirects fit into a sustainable SEO strategy.",
      readTime: "~11 min read",
      category: "SEO",
    },
    {
      href: "/blogs/qr-codes-vs-short-links",
      title: "QR Codes vs Short Links: Which One Should You Use?",
      description: "A practical comparison of QR codes and short links, and how to combine them for print, packaging, and event campaigns.",
      readTime: "~8 min read",
      category: "URL Shortening",
    },
    {
      href: "/blogs/utm-parameters-guide",
      title: "UTM Parameters Explained",
      description: "A complete guide to building UTM tags that scale, and pairing them with short links for clean, reliable tracking.",
      readTime: "~10 min read",
      category: "URL Shortening",
    },
    {
      href: "/blogs/link-phishing-safety",
      title: "Short Link Safety: Spotting Malicious Redirects",
      description: "How to preview short links safely, spot phishing patterns, and choose (or build) a trustworthy URL shortener.",
      readTime: "~9 min read",
      category: "URL Shortening",
    },
    {
      href: "/blogs/bulk-url-shortening-api",
      title: "Bulk URL Shortening with the API",
      description: "Automate short link creation at scale: batching requests, custom aliases, error handling, and CSV import patterns.",
      readTime: "~10 min read",
      category: "URL Shortening",
    },
  ];

  const [featured, ...articles] = blogs;

  return (
    <div className="min-h-screen bg-neutral-50 px-5 pt-28 pb-16 text-neutral-950 sm:px-8 sm:pb-24">
      <div className="mx-auto max-w-6xl">
        <header className="mb-10 max-w-2xl sm:mb-12">
          <h1 className="mb-4 text-4xl font-bold tracking-tight sm:text-5xl">TinyUR Blog</h1>
          <p className="text-lg leading-relaxed text-neutral-600">
            Guides to shortening, sharing, and measuring links across the web.
          </p>
        </header>

        <Link
          prefetch={false}
          href={featured.href}
          className="group mb-10 flex flex-col justify-between gap-8 rounded-3xl border border-blue-200 bg-blue-50 p-6 transition-colors hover:border-blue-400 sm:p-10 md:flex-row md:items-end"
        >
          <div className="max-w-2xl">
            <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
              <span className="font-semibold text-blue-800">Featured guide</span>
              <span className="inline-flex items-center gap-1.5 text-neutral-600">
                <FiClock aria-hidden="true" /> {featured.readTime}
              </span>
            </div>
            <h2 className="mb-3 text-2xl font-bold tracking-tight sm:text-3xl">{featured.title}</h2>
            <p className="leading-relaxed text-neutral-700">{featured.description}</p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-blue-800">
            Read guide <FiArrowRight aria-hidden="true" className="size-4 transition-transform motion-safe:group-hover:translate-x-1" />
          </span>
        </Link>

        <h2 className="mb-5 text-2xl font-bold tracking-tight">More guides</h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((blog) => (
            <Link
              prefetch={false}
              key={blog.href}
              href={blog.href}
              className="group flex flex-col rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm transition-colors hover:border-blue-300"
            >
              <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                <span className="font-semibold text-blue-800">{blog.category}</span>
                <span className="inline-flex items-center gap-1.5 text-neutral-600">
                  <FiClock aria-hidden="true" /> {blog.readTime}
                </span>
              </div>
              <h3 className="mb-2 text-xl font-bold leading-tight group-hover:text-blue-800">{blog.title}</h3>
              <p className="mb-5 text-sm leading-relaxed text-neutral-600">{blog.description}</p>
              <span className="mt-auto inline-flex items-center gap-2 text-sm font-semibold text-blue-800">
                Read guide <FiArrowRight aria-hidden="true" className="size-4 transition-transform motion-safe:group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
