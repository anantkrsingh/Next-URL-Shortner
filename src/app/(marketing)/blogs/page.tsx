import type { Metadata } from "next";
import Link from "next/link";
import { FiArrowRight, FiBookOpen, FiClock, FiLink, FiMail, FiMonitor, FiShare2 } from "react-icons/fi";
import { campaignGuides } from "./campaign-guides";

const title = "TinyUR Blog | Short Links, QR Codes and Campaign Tracking";
const description = "Practical guides to branded short links, QR codes, and click tracking for events, WhatsApp, and other campaigns.";
const canonical = "https://tinyur.in/blogs";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical },
  openGraph: { title, description, url: canonical, type: "website" },
  twitter: { card: "summary", title, description },
};

type GuideCard = {
  href: string;
  title: string;
  description: string;
  readTime?: string;
  category: string;
};

const linkGuides: GuideCard[] = [
    {
      href: "/blogs/how-url-shortners-work",
      title: "How URL Shorteners Work",
      description: "A deep dive into the mechanics of shortening, redirecting, tracking, and the infrastructure behind reliable short links.",
      readTime: "10 min read",
      category: "URL Shortening",
    },
    {
      href: "/blogs/branded-links-guide",
      title: "What Are Branded Links?",
      description: "Understand custom domains and use branded links to compare clicks across campaigns.",
      readTime: "8 min read",
      category: "URL Shortening",
    },
    {
      href: "/blogs/url-shortening-best-practices",
      title: "URL Shortening Best Practices",
      description: "Essential strategies for creating effective short links: security, analytics, custom domains, and link management at scale.",
      readTime: "9 min read",
      category: "URL Shortening",
    },
    {
      href: "/blogs/short-links-for-social-media",
      title: "Short Links for WhatsApp, Instagram, SMS, and Email",
      description: "How each platform treats links — clickability, previews, character limits — and how to share short links well on every channel.",
      readTime: "9 min read",
      category: "URL Shortening",
    },
    {
      href: "/blogs/measuring-link-clicks",
      title: "How to Measure Link Clicks and Know What They Mean",
      description: "What click counts measure, why they differ from analytics, and how to compare channels with one short link per placement.",
      readTime: "9 min read",
      category: "URL Shortening",
    },
    {
      href: "/blogs/custom-alias-guide",
      title: "How to Choose a Custom Short Link Alias",
      description: "Naming patterns, character rules, and common mistakes for short link aliases people can read, say, and trust.",
      readTime: "8 min read",
      category: "URL Shortening",
    },
    {
      href: "/blogs/white-hat-seo-vs-black-hat-seo",
      title: "White Hat SEO vs Black Hat SEO",
      description: "Tactics on both sides, what penalties look like, and how short links and redirects fit into a sustainable SEO strategy.",
      readTime: "11 min read",
      category: "SEO",
    },
    {
      href: "/blogs/qr-codes-vs-short-links",
      title: "QR Codes vs Short Links: Which One Should You Use?",
      description: "A practical comparison of QR codes and short links, and how to combine them for print, packaging, and event campaigns.",
      readTime: "8 min read",
      category: "URL Shortening",
    },
    {
      href: "/blogs/utm-parameters-guide",
      title: "UTM Parameters Explained",
      description: "A complete guide to building UTM tags that scale, and pairing them with short links for clean, reliable tracking.",
      readTime: "10 min read",
      category: "URL Shortening",
    },
    {
      href: "/blogs/link-phishing-safety",
      title: "Short Link Safety: Spotting Malicious Redirects",
      description: "How to preview short links safely, spot phishing patterns, and choose (or build) a trustworthy URL shortener.",
      readTime: "9 min read",
      category: "URL Shortening",
    },
    {
      href: "/blogs/bulk-url-shortening-api",
      title: "Bulk URL Shortening with the API",
      description: "Automate short link creation at scale: batching requests, custom aliases, error handling, and CSV import patterns.",
      readTime: "10 min read",
      category: "URL Shortening",
    },
  ];


const technicalGuides: GuideCard[] = [
  {
    href: "/blogs/react-vs-nextjs",
    title: "React vs Next.js",
    description: "Compare rendering, routing, and deployment when choosing a framework.",
    category: "Development",
  },
  {
    href: "/blogs/sql-vs-nosql",
    title: "SQL vs NoSQL Databases",
    description: "Compare data models and see where relational and document databases fit.",
    category: "Databases",
  },
  {
    href: "/blogs/salting-and-hashing",
    title: "Salting and Hashing",
    description: "Understand the role of salts and password hashing in secure storage.",
    category: "Security",
  },
  {
    href: "/blogs/symmetric-vs-asymmetric-encryption",
    title: "Symmetric vs Asymmetric Encryption",
    description: "Learn how the two approaches differ and where they work together.",
    category: "Security",
  },
];

function ReadTime({ value }: { value: string }) {
  return <span className="inline-flex items-center gap-1.5"><FiClock aria-hidden="true" /> {value}</span>;
}

function CardGrid({ articles }: { articles: GuideCard[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {articles.map((article) => (
        <li key={article.href} className="flex min-w-0">
          <Link href={article.href} prefetch={false} className="group flex w-full flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-blue-300 hover:shadow-md">
            <div className="mb-4 flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-600">
              <span className="rounded-full bg-blue-50 px-2.5 py-1 text-blue-900">{article.category}</span>
              {article.readTime && <ReadTime value={article.readTime} />}
            </div>
            <h3 className="text-xl font-extrabold leading-snug text-slate-950 group-hover:text-blue-800">{article.title}</h3>
            <p className="mb-5 mt-2 text-sm leading-relaxed text-slate-600">{article.description}</p>
            <span className="mt-auto inline-flex items-center gap-2 text-sm font-bold text-blue-800">
              Read guide <FiArrowRight aria-hidden="true" className="transition-transform motion-safe:group-hover:translate-x-1" />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function BlogsPage() {
  const featured = campaignGuides.events;

  return (
    <div className="mx-auto max-w-6xl px-5 pb-16 pt-28 sm:px-8 sm:pb-24">
      <header className="mb-9 max-w-2xl">
        <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-sm font-bold text-blue-900">
          <FiBookOpen aria-hidden="true" /> TinyUR resources
        </p>
        <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-slate-950 sm:text-6xl">TinyUR Blog</h1>
        <p className="mt-3 text-lg leading-relaxed text-slate-600">
          Learn to create branded links, share them across channels, and see which placements get clicks.
        </p>
      </header>
      <nav aria-label="Browse blog topics" className="mb-8 flex flex-wrap gap-2 text-sm font-bold text-slate-700">
        {([["#campaigns", "Campaign guides"], ["#short-links", "Short links and QR"], ["#development", "Development"]] as const).map(([href, label]) => (
          <a key={href} href={href} className="rounded-full border border-slate-200 bg-white px-4 py-2 hover:border-blue-300 hover:text-blue-800">{label}</a>
        ))}
      </nav>
      <section id="campaigns" aria-labelledby="campaign-heading" className="mb-14">
        <h2 id="campaign-heading" className="mb-4 text-2xl font-extrabold tracking-tight">Campaign guides</h2>
        <Link href={featured.href} prefetch={false} className="group mb-4 grid items-center gap-6 overflow-hidden rounded-3xl border border-blue-200 bg-linear-to-br from-white via-blue-50 to-indigo-100 p-6 transition hover:border-blue-400 sm:p-10 md:grid-cols-[1.35fr_1fr]">
          <div>
            <div className="mb-4 flex flex-wrap items-center gap-3 text-sm font-bold text-slate-600">
              <span className="rounded-full bg-blue-100 px-3 py-1 text-blue-900">Featured guide</span>
              <ReadTime value={featured.readTime} />
            </div>
            <h3 className="max-w-xl text-3xl font-extrabold leading-tight tracking-tight text-slate-950 sm:text-4xl">{featured.title}</h3>
            <p className="mt-3 max-w-lg leading-relaxed text-slate-700">{featured.description}</p>
            <span className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#2c5ff6] px-5 py-2.5 text-sm font-bold text-white group-hover:bg-[#1f4cdb]">
              Read guide <FiArrowRight aria-hidden="true" />
            </span>
          </div>
          <div aria-hidden="true" className="hidden grid-cols-2 items-center gap-3 rounded-2xl border border-white/80 bg-white/65 p-5 shadow-sm md:grid">
            <span className="col-span-2 flex min-w-0 items-center gap-3 rounded-xl border border-blue-100 bg-white p-3 text-sm font-bold text-blue-900">
              <FiLink className="shrink-0" /> <span className="truncate">go.example.com/register</span>
            </span>
            <span className="flex items-center gap-2 rounded-lg bg-blue-100/80 p-3 text-sm font-bold text-blue-900"><FiMail /> Email</span>
            <span className="flex items-center gap-2 rounded-lg bg-indigo-100/80 p-3 text-sm font-bold text-indigo-900"><FiShare2 /> Poster</span>
          </div>
        </Link>
        <CardGrid articles={[campaignGuides.whatsapp, ...linkGuides.filter((item) => item.href === "/blogs/branded-links-guide" || item.href === "/blogs/utm-parameters-guide")]} />
      </section>
      <section id="short-links" aria-labelledby="links-heading" className="mb-14">
        <h2 id="links-heading" className="mb-4 text-2xl font-extrabold tracking-tight">Short links and QR codes</h2>
        <CardGrid articles={linkGuides.filter((item) => item.href !== "/blogs/branded-links-guide" && item.href !== "/blogs/utm-parameters-guide" && item.href !== "/blogs/bulk-url-shortening-api")} />
      </section>
      <section id="development" aria-labelledby="dev-heading">
        <h2 id="dev-heading" className="mb-4 inline-flex items-center gap-2 text-2xl font-extrabold tracking-tight"><FiMonitor aria-hidden="true" className="text-blue-800" /> Development guides</h2>
        <CardGrid articles={[...linkGuides.filter((item) => item.href === "/blogs/bulk-url-shortening-api"), ...technicalGuides]} />
      </section>
    </div>
  );
}
