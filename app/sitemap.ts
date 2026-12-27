import type { MetadataRoute } from "next";
import { getWeeklyDigestList } from "@/lib/digest";
import { getSummarizedPapers } from "@/lib/papers";
import { digestUrl, paperUrl } from "@/lib/routing";
import { absoluteUrl } from "@/lib/seo";

// Sitemaps are cached at build time by default; refresh so new weekly digests appear.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [allDigests, papers] = await Promise.all([getWeeklyDigestList("vi"), getSummarizedPapers()]);
  const digests = allDigests.filter((digest) => digest.status === "success");

  return [
    {
      url: absoluteUrl("/"),
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: absoluteUrl("/digest"),
      lastModified: digests[0]?.generated_at,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: absoluteUrl("/papers"),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    ...papers.map((paper) => ({
      url: paperUrl(paper),
      lastModified: paper.generated_at,
      changeFrequency: "yearly" as const,
      priority: 0.7,
    })),
    ...digests.map((digest) => ({
      url: digestUrl(digest),
      lastModified: digest.generated_at,
      changeFrequency: "yearly" as const,
      priority: 0.7,
    })),
  ];
}
