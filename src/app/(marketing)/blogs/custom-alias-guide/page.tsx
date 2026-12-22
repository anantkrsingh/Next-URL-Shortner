import Link from "next/link";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "How to Choose a Custom Short Link Alias People Remember | Tinyur",
  description:
    "A practical guide to custom URL aliases: what makes an alias memorable, naming patterns for campaigns, characters to avoid, and mistakes that make short links harder to trust.",
  alternates: {
    canonical: "https://tinyur.in/blogs/custom-alias-guide",
  },
  openGraph: {
    title: "How to Choose a Custom Short Link Alias People Remember | Tinyur",
    description:
      "Naming patterns, character rules, and common mistakes for custom short link aliases.",
    url: "https://tinyur.in/blogs/custom-alias-guide",
    type: "article",
  },
  twitter: {
    card: "summary",
    title: "How to Choose a Custom Short Link Alias People Remember",
    description:
      "Naming patterns, character rules, and common mistakes for custom short link aliases.",
  },
};

export default function CustomAliasGuidePage() {
  return (
    <article className="blog-article">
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
            How to Choose a Custom Short Link Alias People Remember
          </h1>

          <p className="text-xl text-slate-700 leading-relaxed">
            A random short code like <code className="text-blue-800">tinyur.in/x7Kp2</code> works fine in a clickable post. The moment someone has to read it aloud, type it, or decide whether to trust it, a well-chosen alias wins.
          </p>
        </header>

        <div className="blog-article-body">
          <section className="mb-12 bg-white rounded-2xl p-8 border border-slate-200">
            <h2 className="text-3xl font-bold text-slate-950 mb-4">When a Custom Alias Is Worth It</h2>
            <p className="text-slate-700 leading-relaxed mb-4">
              Auto-generated codes are short and guaranteed unique, which is all you need for links that are only ever clicked. Custom aliases earn their keep anywhere a human interacts with the link text itself:
            </p>
            <ul className="space-y-3 text-slate-700">
              <li className="flex items-start">
                <span className="text-blue-800 mr-3 text-xl">▹</span>
                <span><strong className="text-slate-950">Spoken links</strong> — podcasts, webinars, videos, and conference talks where people hear the link once</span>
              </li>
              <li className="flex items-start">
                <span className="text-blue-800 mr-3 text-xl">▹</span>
                <span><strong className="text-slate-950">Printed links</strong> — posters, packaging, business cards, and slides that have to be typed by hand</span>
              </li>
              <li className="flex items-start">
                <span className="text-blue-800 mr-3 text-xl">▹</span>
                <span><strong className="text-slate-950">Trust-sensitive links</strong> — emails and messages where a readable word reassures people about where they&apos;re going</span>
              </li>
              <li className="flex items-start">
                <span className="text-blue-800 mr-3 text-xl">▹</span>
                <span><strong className="text-slate-950">Links you&apos;ll reuse</strong> — a resume, portfolio, or signup page you share for months</span>
              </li>
            </ul>
          </section>

          <section className="mb-12">
            <h2 className="text-3xl font-bold text-slate-950 mb-6">Five Rules for a Good Alias</h2>
            <div className="space-y-6">
              <div className="bg-white rounded-xl p-6 border border-slate-200">
                <h3 className="text-xl font-semibold text-slate-950 mb-3">1. Describe the destination</h3>
                <p className="text-slate-700">
                  The alias should tell people what they&apos;ll get: <code className="text-blue-800">/webinar-signup</code>, <code className="text-blue-800">/menu</code>, <code className="text-blue-800">/priya-resume</code>. If someone sees only the link, they should be able to guess the page.
                </p>
              </div>
              <div className="bg-white rounded-xl p-6 border border-slate-200">
                <h3 className="text-xl font-semibold text-slate-950 mb-3">2. Keep it short, but not cryptic</h3>
                <p className="text-slate-700">
                  One to three words is the sweet spot. <code className="text-blue-800">/q3-report</code> is better than both <code className="text-blue-800">/q3r</code> (meaningless) and <code className="text-blue-800">/quarterly-financial-report-third-quarter</code> (defeats the point of a short link).
                </p>
              </div>
              <div className="bg-white rounded-xl p-6 border border-slate-200">
                <h3 className="text-xl font-semibold text-slate-950 mb-3">3. Use lowercase and hyphens</h3>
                <p className="text-slate-700">
                  Short link aliases are usually case-sensitive, so <code className="text-blue-800">/Menu</code> and <code className="text-blue-800">/menu</code> can be different links. Sticking to lowercase removes the guesswork. Hyphens are easier to read and say than underscores, which can disappear when a link is underlined.
                </p>
              </div>
              <div className="bg-white rounded-xl p-6 border border-slate-200">
                <h3 className="text-xl font-semibold text-slate-950 mb-3">4. Avoid look-alike characters</h3>
                <p className="text-slate-700">
                  In printed or spoken links, the letter <code className="text-blue-800">l</code>, the digit <code className="text-blue-800">1</code>, and capital <code className="text-blue-800">I</code> are easily confused, as are <code className="text-blue-800">O</code> and <code className="text-blue-800">0</code>. Words avoid this problem almost entirely.
                </p>
              </div>
              <div className="bg-white rounded-xl p-6 border border-slate-200">
                <h3 className="text-xl font-semibold text-slate-950 mb-3">5. Don&apos;t put dates in evergreen links</h3>
                <p className="text-slate-700">
                  <code className="text-blue-800">/pricing-2026</code> looks stale next year. Add a date only when the content really is tied to it, like an event or a yearly report.
                </p>
              </div>
            </div>
          </section>

          <section className="mb-12">
            <h2 className="text-3xl font-bold text-slate-950 mb-6">Naming Patterns for Campaigns</h2>
            <p className="text-slate-700 leading-relaxed mb-6">
              Once you create more than a handful of links, a consistent pattern stops aliases from colliding and makes them easier to find later. Pick one pattern and use it everywhere:
            </p>
            <div className="bg-white rounded-xl p-6 border border-slate-200 mb-6">
              <ul className="space-y-3 text-slate-700">
                <li><code className="text-blue-800">/topic-channel</code> — <code className="text-blue-800">/launch-email</code>, <code className="text-blue-800">/launch-insta</code>, <code className="text-blue-800">/launch-poster</code></li>
                <li><code className="text-blue-800">/event-purpose</code> — <code className="text-blue-800">/devfest-slides</code>, <code className="text-blue-800">/devfest-feedback</code></li>
                <li><code className="text-blue-800">/brand-product</code> — <code className="text-blue-800">/acme-shoes</code>, <code className="text-blue-800">/acme-bags</code></li>
              </ul>
            </div>
            <p className="text-slate-700 leading-relaxed">
              The topic-channel pattern is especially useful because each channel gets its own link and therefore its own click count. You can compare how the email performed against the Instagram post without any extra tooling. For deeper attribution, combine it with UTM tags on the destination URL — see our <Link prefetch={false} href="/blogs/utm-parameters-guide" className="text-blue-800 hover:text-blue-950 underline underline-offset-2">UTM parameters guide</Link>.
            </p>
          </section>

          <section className="mb-12 bg-white rounded-2xl p-8 border border-slate-200">
            <h2 className="text-3xl font-bold text-slate-950 mb-4">Alias Rules on TinyUR</h2>
            <p className="text-slate-700 leading-relaxed mb-4">
              TinyUR aliases can be 3 to 50 characters long and may contain letters, numbers, hyphens, and underscores. Spaces, slashes, dots, and emoji aren&apos;t allowed because they either break URLs or get encoded into unreadable strings when shared.
            </p>
            <p className="text-slate-700 leading-relaxed">
              Aliases are first come, first served. If the one you want is taken, add context rather than a random number: <code className="text-blue-800">/menu-cafe-pune</code> is still readable, while <code className="text-blue-800">/menu7</code> looks like a typo.
            </p>
          </section>

          <section className="mb-12">
            <h2 className="text-3xl font-bold text-slate-950 mb-6">Mistakes That Hurt Trust</h2>
            <ul className="space-y-3 text-slate-700">
              <li className="flex items-start">
                <span className="text-blue-800 mr-3 text-xl">▹</span>
                <span><strong className="text-slate-950">Misleading aliases.</strong> An alias like <code className="text-blue-800">/free-gift</code> that leads to a signup wall teaches people not to click your links.</span>
              </li>
              <li className="flex items-start">
                <span className="text-blue-800 mr-3 text-xl">▹</span>
                <span><strong className="text-slate-950">Impersonating other brands.</strong> Aliases using another company&apos;s name look like phishing, and links like these are removed when reported.</span>
              </li>
              <li className="flex items-start">
                <span className="text-blue-800 mr-3 text-xl">▹</span>
                <span><strong className="text-slate-950">Reusing an alias for something new.</strong> Old posts and printed material keep pointing at it. Create a new alias instead.</span>
              </li>
            </ul>
            <p className="text-slate-700 leading-relaxed mt-6">
              For more on how readers judge whether a short link is safe, read <Link prefetch={false} href="/blogs/link-phishing-safety" className="text-blue-800 hover:text-blue-950 underline underline-offset-2">Short Link Safety: Spotting Malicious Redirects</Link>.
            </p>
          </section>

          <section className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-8 border border-slate-200">
            <h2 className="text-3xl font-bold text-slate-950 mb-4">Key Takeaways</h2>
            <ul className="space-y-3 text-slate-700">
              <li className="flex items-start">
                <span className="text-blue-800 mr-3 text-xl">▹</span>
                <span>Use custom aliases wherever people will read, hear, or type the link</span>
              </li>
              <li className="flex items-start">
                <span className="text-blue-800 mr-3 text-xl">▹</span>
                <span>Describe the destination in one to three lowercase, hyphenated words</span>
              </li>
              <li className="flex items-start">
                <span className="text-blue-800 mr-3 text-xl">▹</span>
                <span>Use one link per channel so each gets its own click count</span>
              </li>
              <li className="flex items-start">
                <span className="text-blue-800 mr-3 text-xl">▹</span>
                <span>Never make an alias promise something the page doesn&apos;t deliver</span>
              </li>
            </ul>
          </section>

          <div className="mt-12 flex flex-wrap items-center gap-4 text-sm">
            <Link prefetch={false} href="/blogs" className="underline underline-offset-2 text-blue-800 hover:text-blue-950">
              ← Back to Blogs
            </Link>
            <Link prefetch={false} href="/blogs/branded-links-guide" className="underline underline-offset-2 text-blue-800 hover:text-blue-950">
              What Are Branded Links?
            </Link>
            <Link prefetch={false} href="/" className="underline underline-offset-2 text-blue-800 hover:text-blue-950">
              Create a Short Link
            </Link>
          </div>
        </div>
    </article>
  );
}
