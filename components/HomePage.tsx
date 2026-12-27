import { Bricolage_Grotesque } from "next/font/google";
import { LandingPage } from "@/components/LandingPage";
import { getLatestLabPosts } from "@/lib/articles";
import { getWeeklyDigestList } from "@/lib/digest";
import { type Locale, localePath, translator } from "@/lib/i18n";
import { getPapers } from "@/lib/papers";
import { absoluteUrl, organizationJsonLd, SITE_DESCRIPTION, SITE_DESCRIPTION_EN, SITE_NAME } from "@/lib/seo";

const display = Bricolage_Grotesque({
  subsets: ["latin", "vietnamese"],
  variable: "--font-paper",
});

/** The landing page with its latest content, in either language. */
export async function HomePage({ locale }: { locale: Locale }) {
  const [posts, { papers }, digests] = await Promise.all([getLatestLabPosts(4), getPapers(locale), getWeeklyDigestList(locale, 8)]);

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: SITE_NAME,
      alternateName: "aiwar.site",
      url: absoluteUrl(localePath("/", locale)),
      description: translator(locale)(SITE_DESCRIPTION, SITE_DESCRIPTION_EN),
      inLanguage: locale,
    },
    organizationJsonLd(),
  ];

  return (
    <div className={display.variable}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
      />
      <LandingPage
        posts={posts}
        // Few papers have an English headline at first; their cards show the title and abstract.
        papers={papers.filter((paper) => paper.headline || locale === "en").slice(0, 3)}
        digests={digests.filter((digest) => digest.status === "success").slice(0, 5)}
        locale={locale}
      />
    </div>
  );
}
