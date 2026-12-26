import type { NextConfig } from "next";
import { IMAGE_REMOTE_PATTERNS } from "./lib/image-hosts";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: IMAGE_REMOTE_PATTERNS,
    // Few widths, kept for long: each new size of an image counts toward Vercel's quota.
    imageSizes: [192, 384],
    deviceSizes: [640, 828, 1200, 1640],
    minimumCacheTTL: 60 * 60 * 24 * 31,
  },
};

export default nextConfig;
