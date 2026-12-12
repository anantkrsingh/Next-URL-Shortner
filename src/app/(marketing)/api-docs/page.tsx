import ApiDocsClient, { type Endpoint } from "@/components/api-docs-client";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "API Docs | TinyUR",
  description:
    "Complete guide to the TinyUR URL shortener platform API, Free URL Shortener API, Unlimited API Calls",

  keywords: [
    "Free URL Shortener API",
    "URL Shortener",
    "Free URL Shortener",
    "API Documentation",
    "Unlimited API Calls",
    "Free URL Sortner API",
    "Simple URL Shortener API",
    "Simple URL Shortener API",
    "Implement URL Shortener API",
    "Implement URL Shortener API in your project",
  ],
  icons: "/api.png",
  robots: {
    index: true,
    follow: true,
    nocache: true,
    googleBot: {
      index: true,
      follow: true,
      noimageindex: false,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  metadataBase: new URL("https://tinyur.in"),
  openGraph: {
    images: {
      url: "https://tinyur.in/api.png",
      height: 64,
      width: 64,
      alt: "API Documentation - TinyUR URL Shortener",
    },
    title: "API Documentation - TinyUR URL Shortener",
    description:
      "Complete guide to the TinyUR URL Shortener API, Free URL Sortner API, Unlimited API Calls",
    url: "https://tinyur.in/api-docs",
    type: "website",
    siteName: "TinyUR URL Shortener",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "API Documentation - TinyUR URL Shortener",
    description: "Complete guide to the TinyUR URL Shortener API with unlimited API calls.",
    images: [
      {
        url: "https://tinyur.in/api.png",
        width: 64,
        height: 64,
      },
    ],
    site: "@tinyur",
    creator: "@tinyur",
  },
};

const endpoints: Endpoint[] = [
  {
    title: "Shorten URL",
    method: "POST",
    endpoint: "/api/shorten",
    successStatus: 201,
    requestExample: {
      url: "https://example.com/very-long-url",
      customAlias: "my-custom-alias",
    },
    description:
      "Create a short URL with an optional custom alias. Without an alias, each request creates a fresh short link, even for the same destination. Pass a personal API key (Account → API in your dashboard) as a Bearer token to save the link to your account; omit it to shorten anonymously. A key that's present but wrong is rejected with an error rather than falling back to anonymous.",
    parameters: [
      {
        name: "Authorization",
        type: "header",
        required: false,
        description: "Bearer <your API key> — attributes the short link to your account",
        example: "Bearer tur_live_xxxxxxxxxxxxxxxxxxxxxxxx",
      },
      {
        name: "url",
        type: "string",
        required: true,
        description: "The URL to be shortened",
        example: "https://example.com/very-long-url",
      },
      {
        name: "customAlias",
        type: "string",
        required: false,
        description:
          "Custom alias for the short URL (3-50 characters: letters, numbers, hyphens, or underscores). Site routes and other reserved aliases are unavailable.",
        example: "my-custom-alias",
      },
    ],
    response: {
      success: {
        originalUrl: "string",
        shortCode: "string",
        shortUrl: "string",
      },
      error: {
        error: "string",
      },
    },
  },
  {
    title: "Create a prefixed link",
    method: "POST",
    endpoint: "/api/links/prefix",
    note: "Only for Pro users",
    successStatus: 201,
    description:
      "Create a short link with a path prefix, such as https://tinyur.in/launch/spring-sale. This endpoint requires an active paid subscription. Use a Bearer API key for external requests or sign in to test it in the browser.",
    requestExample: {
      originalUrl: "https://example.com/spring-sale",
      prefix: "launch",
      customAlias: "spring-sale",
    },
    parameters: [
      {
        name: "Authorization",
        type: "header",
        required: false,
        description: "Use a Bearer API key when sending requests outside a signed-in browser session.",
        example: "Bearer tur_live_xxxxxxxxxxxxxxxxxxxxxxxx",
      },
      {
        name: "originalUrl",
        type: "string",
        required: true,
        description: "The destination URL, starting with http:// or https://.",
        example: "https://example.com/spring-sale",
      },
      {
        name: "prefix",
        type: "string",
        required: true,
        description: "The first path segment. Use 2–20 letters, numbers, hyphens, or underscores. Prefixes are lowercased and reserved values are rejected.",
        example: "launch",
      },
      {
        name: "customAlias",
        type: "string",
        required: false,
        description: "Use 2–30 letters, numbers, hyphens, or underscores. The alias must be unique within the prefix. Omit it to use a generated short code.",
        example: "spring-sale",
      },
      {
        name: "domainId",
        type: "string",
        required: false,
        description: "Copy this ID from Your domains in your account. The domain must be verified and active.",
        example: "507f1f77bcf86cd799439011",
      },
    ],
    response: {
      success: {
        id: "507f1f77bcf86cd799439012",
        prefix: "launch",
        shortCode: "Ab3xY",
        customAlias: "spring-sale",
        domainId: null,
        domainHostname: null,
        path: "/launch/spring-sale",
        originalUrl: "https://example.com/spring-sale",
        clicks: 0,
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
      error: {
        error: "An active paid subscription is required for this feature.",
      },
    },
  },
];

export default function ApiDocs() {
  return (
    <div className="min-h-screen bg-neutral-50 px-5 pt-28 pb-16 text-neutral-950 sm:px-8 sm:pb-24">
      <div className="mx-auto max-w-6xl">
        <header className="mb-10 max-w-2xl sm:mb-12">
          <h1 className="mb-4 text-4xl font-bold tracking-tight sm:text-5xl">API Documentation</h1>
          <p className="text-lg leading-relaxed text-neutral-600">
            Integrate URL shortening into your application. Review the endpoints, request parameters,
            and response examples, or send a test request from this page.
          </p>
        </header>
        <ApiDocsClient endpoints={endpoints} />
      </div>
    </div>
  );
}
