import type { NextConfig } from "next";
import { LOCALE_COOKIE } from "./lib/i18n";
import { IMAGE_REMOTE_PATTERNS } from "./lib/image-hosts";

// Public pages that are cached for everyone, so they cannot read the language
// cookie themselves. app/en holds their English copies.
const CACHED_PAGES = ["/", "/login", "/digest", "/digest/:slug"];

const nextConfig: NextConfig = {
  async rewrites() {
    return {
      beforeFiles: CACHED_PAGES.map((source) => ({
        source,
        has: [{ type: "cookie" as const, key: LOCALE_COOKIE, value: "en" }],
        destination: source === "/" ? "/en" : `/en${source}`,
      })),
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
