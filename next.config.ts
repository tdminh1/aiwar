import type { NextConfig } from "next";
import { LOCALE_COOKIE } from "./lib/i18n";
import { IMAGE_REMOTE_PATTERNS } from "./lib/image-hosts";

const CHOSE_ENGLISH = [{ type: "cookie" as const, key: LOCALE_COOKIE, value: "en" }];

const nextConfig: NextConfig = {
  async redirects() {
    // Other public addresses name their language, so shared links open as they were sent.
    // Links inside the site (requests with an `rsc` header) are left alone: they stay in the page's language.
    return [
      { source: "/", has: CHOSE_ENGLISH, missing: [{ type: "header", key: "rsc" }], destination: "/en", permanent: false },
    ];
  },
  async rewrites() {
    return {
      // One address in both languages. The page is cached, so it cannot read the cookie itself.
      beforeFiles: [{ source: "/login", has: CHOSE_ENGLISH, destination: "/en/login" }],
      afterFiles: [],
      fallback: [],
    };
  },
  images: {
    remotePatterns: IMAGE_REMOTE_PATTERNS,
    // Few widths, kept for long: each new size of an image counts toward Vercel's quota.
    imageSizes: [192, 384],
    deviceSizes: [640, 828, 1200, 1640],
    minimumCacheTTL: 60 * 60 * 24 * 31,
  },
};

export default nextConfig;
