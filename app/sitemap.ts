import type { MetadataRoute } from "next";
import { getWeeklyDigestList } from "@/lib/digest";
import { digestUrl } from "@/lib/routing";
import { absoluteUrl } from "@/lib/seo";

// Sitemaps are cached at build time by default; refresh so new weekly digests appear.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const digests = (await getWeeklyDigestList()).filter((digest) => digest.status === "success");

  return [
    {
      url: absoluteUrl("/"),
      lastModified: new Date(),
      changeFrequency: "hourly",
      priority: 1,
    },
    {
      url: absoluteUrl("/digest"),
      lastModified: digests[0]?.generated_at,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    ...digests.map((digest) => ({
      url: digestUrl(digest),
      lastModified: digest.generated_at,
      changeFrequency: "yearly" as const,
      priority: 0.7,
    })),
  ];
}
