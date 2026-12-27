import type { Metadata } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import { LandingPage } from "@/components/LandingPage";
import { getLatestLabPosts } from "@/lib/articles";
import { getWeeklyDigestList } from "@/lib/digest";
import { getPapers } from "@/lib/papers";
import { absoluteUrl, organizationJsonLd, SITE_DESCRIPTION, SITE_NAME } from "@/lib/seo";

const display = Bricolage_Grotesque({
  subsets: ["latin", "vietnamese"],
  variable: "--font-paper",
});

// Served from cache and refreshed, so new posts, papers, and digests appear.
export const revalidate = 300;

// Title, description, and share text are the site's defaults, in app/layout.tsx.
export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default async function Home() {
  const [posts, { papers }, digests] = await Promise.all([getLatestLabPosts(4), getPapers(), getWeeklyDigestList(8)]);

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: SITE_NAME,
      alternateName: "aiwar.site",
      url: absoluteUrl("/"),
      description: SITE_DESCRIPTION,
      inLanguage: "vi",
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
        papers={papers.filter((paper) => paper.headline).slice(0, 3)}
        digests={digests.filter((digest) => digest.status === "success").slice(0, 5)}
      />
    </div>
  );
}
