import type { MetadataRoute } from "next";
import { getWeeklyDigestList } from "@/lib/digest";
import { getIndustries } from "@/lib/industry-cases";
import { getSummarizedPapers } from "@/lib/papers";
import { digestPath, industryPath, paperPath } from "@/lib/routing";
import { localePath } from "@/lib/i18n";
import { absoluteUrl, pageAlternates } from "@/lib/seo";

// Sitemaps are cached at build time by default; refresh so new weekly digests appear.
export const revalidate = 3600;

type Entry = Omit<MetadataRoute.Sitemap[number], "url" | "alternates">;

/** A page's Vietnamese address and, once its text is translated, its English one. */
function inBothLanguages(path: string, entry: Entry, hasEnglish = true): MetadataRoute.Sitemap {
  const { languages } = pageAlternates(path, "vi", hasEnglish);
  const alternates = languages ? { alternates: { languages } } : {};
  return (hasEnglish ? (["vi", "en"] as const) : (["vi"] as const)).map((locale) => ({
    url: absoluteUrl(localePath(path, locale)),
    ...entry,
    ...alternates,
  }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [allDigests, papers, industries] = await Promise.all([getWeeklyDigestList("en"), getSummarizedPapers(), getIndustries("vi")]);
  const digests = allDigests.filter((digest) => digest.status === "success");

  return [
    ...inBothLanguages("/", { changeFrequency: "daily", priority: 1 }),
    ...inBothLanguages("/digest", { lastModified: digests[0]?.generated_at, changeFrequency: "weekly", priority: 0.8 }),
    ...inBothLanguages("/papers", { changeFrequency: "weekly", priority: 0.8 }),
    ...(industries.length ? inBothLanguages("/industries", { changeFrequency: "weekly", priority: 0.8 }) : []),
    ...industries.flatMap(({ industry }) =>
      inBothLanguages(industryPath(industry.slug, "vi"), { changeFrequency: "weekly", priority: 0.7 }),
    ),
    ...papers.flatMap((paper) =>
      inBothLanguages(
        paperPath(paper, "vi"),
        { lastModified: paper.generated_at, changeFrequency: "yearly", priority: 0.7 },
        paper.hasEnglish,
      ),
    ),
    ...digests.flatMap((digest) =>
      inBothLanguages(
        digestPath(digest, "vi"),
        { lastModified: digest.generated_at, changeFrequency: "yearly", priority: 0.7 },
        Boolean(digest.text_locale),
      ),
    ),
  ];
}
