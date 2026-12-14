import Link from "next/link";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "What Are Branded Links? Complete Guide | TinyUR",
  description: "Learn how to use a short domain you own, name campaign links, and measure clicks by placement.",
  alternates: {
    canonical: "https://tinyur.in/blogs/branded-links-guide",
  },
  openGraph: {
    title: "What Are Branded Links? Complete Guide | TinyUR",
    description: "Learn how to use a short domain you own and measure clicks by placement.",
    url: "https://tinyur.in/blogs/branded-links-guide",
    type: "article",
  },
};

export default function BrandedLinksGuidePage() {
  return (
    <article className="blog-article">
        {/* Header */}
        <header className="mb-12">
          <Link prefetch={false}
            href="/blogs"
            className="inline-flex items-center text-blue-800 hover:text-blue-950 mb-6 transition-colors"
          >
            <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Blogs
          </Link>
          
          <div className="flex items-center gap-3 mb-6">
            <span className="text-xs font-semibold text-blue-800 bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
              URL Shortening
            </span>
            <span className="text-slate-600 text-sm">~8 min read</span>
          </div>

          <h1 className="text-4xl md:text-5xl font-bold text-slate-950 mb-6 leading-tight">
            What Are Branded Links?
          </h1>
          
          <p className="text-xl text-slate-700 leading-relaxed">
            Use a short domain you own to give readers a recognizable link and see which placements get clicks.
          </p>
        </header>

        {/* Content */}
        <div className="blog-article-body">
          <section className="mb-12 bg-white rounded-2xl p-8 border border-slate-200">
            <h2 className="text-3xl font-bold text-slate-950 mb-4">Understanding Branded Links</h2>
            <p className="text-slate-700 leading-relaxed mb-4">
              A branded link (also called a custom short link or vanity URL) is a shortened URL that uses your own custom domain name instead of a generic shortener domain. For example:
            </p>
            <div className="bg-slate-50 rounded-lg p-4 border border-slate-200 mb-4">
              <p className="text-slate-600 mb-2">Generic short link:</p>
              <code className="text-blue-800">bit.ly/3xK9mP2</code>
              
              <p className="text-slate-600 mt-4 mb-2">Branded short link:</p>
              <code className="text-green-800">yourbrand.link/summer-sale</code>
            </div>
            <p className="text-slate-700 leading-relaxed">
              The difference is clear: branded links reinforce your brand identity with every share, while generic links are forgettable and can appear suspicious.
            </p>
          </section>

          <section className="mb-12">
            <h2 className="text-3xl font-bold text-slate-950 mb-6">Why Branded Links Matter</h2>
            
            <div className="grid md:grid-cols-2 gap-6 mb-6">
              <div className="bg-white rounded-xl p-6 border border-slate-200">
                <h3 className="text-xl font-semibold text-slate-950 mb-3">🔒 Build Trust</h3>
                <p className="text-slate-700">
                  Users are more likely to click links that clearly display your brand name. Generic short links can look suspicious and reduce click-through rates.
                </p>
              </div>

              <div className="bg-white rounded-xl p-6 border border-slate-200">
                <h3 className="text-xl font-semibold text-slate-950 mb-3">📈 Compare Clicks</h3>
                <p className="text-slate-700">
                  Use a different link for each placement so you can see which ones attract clicks.
                </p>
              </div>

              <div className="bg-white rounded-xl p-6 border border-slate-200">
                <h3 className="text-xl font-semibold text-slate-950 mb-3">🎯 Brand Recognition</h3>
                <p className="text-slate-700">
                  Every link becomes a branding opportunity. Consistent use of branded links strengthens brand recall and recognition.
                </p>
              </div>

              <div className="bg-white rounded-xl p-6 border border-slate-200">
                <h3 className="text-xl font-semibold text-slate-950 mb-3">📊 Better Analytics</h3>
                <p className="text-slate-700">
                  Track performance across campaigns with custom slugs that make sense, making data analysis more intuitive.
                </p>
              </div>
            </div>
          </section>

          <section className="mb-12 bg-white rounded-2xl p-8 border border-slate-200">
            <h2 className="text-3xl font-bold text-slate-950 mb-6">How to Create Branded Links</h2>
            
            <div className="space-y-6">
              <div>
                <h3 className="text-xl font-semibold text-slate-950 mb-3">1. Choose Your Custom Domain</h3>
                <p className="text-slate-700 mb-3">
                  Select a short, memorable domain that represents your brand:
                </p>
                <ul className="list-disc list-inside text-slate-700 space-y-2 ml-4">
                  <li>Use your brand name: <code className="text-blue-800">nike.link</code></li>
                  <li>Create a branded shortener: <code className="text-blue-800">go.yourcompany.com</code></li>
                  <li>Use creative TLDs: <code className="text-blue-800">yourbrand.to</code> or <code className="text-blue-800">yourbrand.ly</code></li>
                </ul>
              </div>

              <div>
                <h3 className="text-xl font-semibold text-slate-950 mb-3">2. Set Up DNS Configuration</h3>
                <p className="text-slate-700">
                  Point your custom domain to your URL shortening service by configuring DNS records (typically CNAME or A records).
                </p>
              </div>

              <div>
                <h3 className="text-xl font-semibold text-slate-950 mb-3">3. Create Meaningful Slugs</h3>
                <p className="text-slate-700 mb-3">
                  Use descriptive, memorable slugs that hint at the destination:
                </p>
                <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                  <p className="text-green-800 mb-1">✓ Good: yourbrand.link/spring-collection</p>
                  <p className="text-green-800 mb-1">✓ Good: yourbrand.link/webinar-2024</p>
                  <p className="text-red-800 mt-3 mb-1">✗ Bad: yourbrand.link/x7k2p</p>
                  <p className="text-red-800">✗ Bad: yourbrand.link/link1</p>
                </div>
              </div>
            </div>
          </section>

          <section className="mb-12">
            <h2 className="text-3xl font-bold text-slate-950 mb-6">Best Practices for Branded Links</h2>
            
            <div className="space-y-4">
              <div className="bg-white rounded-xl p-6 border border-slate-200">
                <h3 className="text-lg font-semibold text-slate-950 mb-2">Keep It Short and Simple</h3>
                <p className="text-slate-700">
                  The whole point of URL shortening is brevity. Keep your custom slugs concise while maintaining clarity.
                </p>
              </div>

              <div className="bg-white rounded-xl p-6 border border-slate-200">
                <h3 className="text-lg font-semibold text-slate-950 mb-2">Use Consistent Naming Conventions</h3>
                <p className="text-slate-700">
                  Develop a naming system for your links (e.g., campaign-name, product-category) to maintain organization.
                </p>
              </div>

              <div className="bg-white rounded-xl p-6 border border-slate-200">
                <h3 className="text-lg font-semibold text-slate-950 mb-2">Make Links Memorable</h3>
                <p className="text-slate-700">
                  Create links that people can remember and even type manually if needed.
                </p>
              </div>

              <div className="bg-white rounded-xl p-6 border border-slate-200">
                <h3 className="text-lg font-semibold text-slate-950 mb-2">Track and Analyze Performance</h3>
                <p className="text-slate-700">
                  Use analytics to understand which links perform best and optimize your strategy accordingly.
                </p>
              </div>
            </div>
          </section>

          <section className="mb-10 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
            <h2 className="mb-4">Test it on one event</h2>
            <p className="mb-4">
              Keep your registration form. Give organizer email, exhibitor invites, and the printed poster separate
              branded links to that same form. Compare clicks in TinyUR and check completed registrations in your
              ticketing tool if it captures campaign tags. Use an editable link in the poster’s QR code, then scan
              it on a phone before printing.
            </p>
            <Link href="/blogs/branded-links-for-event-registration" className="font-bold underline underline-offset-4">
              See the event registration walkthrough
            </Link>
          </section>
          <section className="rounded-3xl border border-blue-200 bg-blue-50 p-6 sm:p-8">
            <h2 className="mb-3">Create links on your own domain</h2>
            <p className="mb-5">Compare TinyUR’s plans or tell us how you want to use branded links.</p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              <Link prefetch={false} href="/pricing" className="blog-cta-button rounded-full px-5 py-2.5 text-sm font-bold">
                See plans for branded links
              </Link>
              <Link prefetch={false} href="/contact" className="text-sm font-bold underline underline-offset-4">
                Ask about campaign setup
              </Link>
            </div>
          </section>
        </div>
    </article>
  );
}
