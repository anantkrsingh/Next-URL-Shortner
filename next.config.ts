import type { NextConfig } from "next";

import { MOVED_BLOG_SLUGS } from "./src/lib/reservedLinkSegments";

const nextConfig: NextConfig = {
  /* config options here */
  async redirects() {
    return [
      ...MOVED_BLOG_SLUGS.map((slug) => ({
        source: `/${slug}`,
        destination: `/blogs/${slug}`,
        permanent: true,
      })),
      // White/black hat posts were merged into the comparison guide
      ...["white-hat-seo", "black-hat-seo"].map((slug) => ({
        source: `/blogs/${slug}`,
        destination: "/blogs/white-hat-seo-vs-black-hat-seo",
        permanent: true,
      })),
    ];
  },
};

export default nextConfig;
