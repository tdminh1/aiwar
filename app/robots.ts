import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/auth/", "/feed", "/login", "/reset-password", "/articles/", "/papers", "/topics/"],
    },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
