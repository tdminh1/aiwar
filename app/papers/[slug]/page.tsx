import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PaperReader } from "@/components/PaperReader";
import { isArticleRead } from "@/lib/article-reads";
import { getSavedPaperSummary } from "@/lib/paper-summary";
import { translator } from "@/lib/i18n";
import { getNextPaper, getPaper } from "@/lib/papers";
import { paperIdFromSlug, paperPath, paperUrl } from "@/lib/routing";
import { absoluteUrl, breadcrumbJsonLd, compactText, SITE_NAME } from "@/lib/seo";
import { getLocale } from "@/lib/locale";
import { getAuthenticatedUser } from "@/lib/supabase/auth-server";

type PaperPageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PaperPageProps): Promise<Metadata> {
  const id = paperIdFromSlug((await params).slug);
  const locale = await getLocale();
  const [paper, summary] = await Promise.all([getPaper(id), id ? getSavedPaperSummary(id, locale) : null]);
  if (!paper) return {};

  const title = `${translator(locale)("Tóm tắt paper", "Paper summary")}: ${paper.title}`;
  const description = compactText(summary?.headline ?? paper.abstract, 160);
  return {
    title,
    description,
    // Until it has a guide, the page only repeats the abstract from arXiv.
    ...(summary ? {} : { robots: { index: false, follow: true } }),
    alternates: { canonical: paperPath(paper) },
    openGraph: {
      type: "article",
      url: paperUrl(paper),
      siteName: SITE_NAME,
      locale: locale === "en" ? "en_US" : "vi_VN",
      title: summary?.headline ?? paper.title,
      description: paper.title,
    },
    twitter: { card: "summary_large_image", title: summary?.headline ?? paper.title, description: paper.title },
  };
}

export default async function PaperPage({ params }: PaperPageProps) {
  const id = paperIdFromSlug((await params).slug);
  if (!id) notFound();

  const [user, locale] = await Promise.all([getAuthenticatedUser(), getLocale()]);
  const [paper, savedSummary, isRead, next] = await Promise.all([
    getPaper(id),
    getSavedPaperSummary(id, locale),
    user ? isArticleRead(user.id, id, "papers") : null,
    getNextPaper(id, locale),
  ]);
  if (!paper) notFound();

  const organization = { "@type": "Organization", name: SITE_NAME, url: absoluteUrl("/") };
  const jsonLd = [
    breadcrumbJsonLd([
      { name: SITE_NAME, path: "/" },
      { name: translator(locale)("Paper AI", "AI papers"), path: "/papers" },
      { name: paper.title, path: paperPath(paper) },
    ]),
    ...(savedSummary
      ? [
          {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: savedSummary.headline,
            image: [`${paperUrl(paper)}/opengraph-image`],
            inLanguage: locale,
            datePublished: savedSummary.generated_at,
            mainEntityOfPage: paperUrl(paper),
            author: organization,
            publisher: organization,
            about: {
              "@type": "ScholarlyArticle",
              name: paper.title,
              url: paper.url,
              author: paper.authors.map((name) => ({ "@type": "Person", name })),
              ...(paper.published_at ? { datePublished: paper.published_at } : {}),
            },
          },
        ]
      : []),
  ];

  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <PaperReader paper={paper} savedSummary={savedSummary} isRead={isRead} next={next} locale={locale} />
    </main>
  );
}
