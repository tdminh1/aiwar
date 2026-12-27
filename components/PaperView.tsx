import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PaperReader } from "@/components/PaperReader";
import { isArticleRead } from "@/lib/article-reads";
import { getSavedPaperSummary } from "@/lib/paper-summary";
import { type Locale, localePath, translator } from "@/lib/i18n";
import { getNextPaper, getPaper } from "@/lib/papers";
import { paperIdFromSlug, paperPath, paperUrl } from "@/lib/routing";
import { absoluteUrl, breadcrumbJsonLd, compactText, pageAlternates, SITE_NAME } from "@/lib/seo";
import { getAuthenticatedUser } from "@/lib/supabase/auth-server";

type PaperViewProps = { slug: string; locale: Locale };

export async function paperMetadata({ slug, locale }: PaperViewProps): Promise<Metadata> {
  const id = paperIdFromSlug(slug);
  if (!id) return {};
  const [paper, summary, english] = await Promise.all([
    getPaper(id),
    getSavedPaperSummary(id, locale),
    getSavedPaperSummary(id, "en"),
  ]);
  if (!paper) return {};

  const title = `${translator(locale)("Tóm tắt paper", "Paper summary")}: ${paper.title}`;
  const description = compactText(summary?.headline ?? paper.abstract, 160);
  return {
    title,
    description,
    // Until it has a guide, the page only repeats the abstract from arXiv.
    ...(summary ? {} : { robots: { index: false, follow: true } }),
    alternates: pageAlternates(paperPath(paper, "vi"), locale, Boolean(english)),
    openGraph: {
      type: "article",
      url: paperUrl(paper, locale),
      siteName: SITE_NAME,
      locale: locale === "en" ? "en_US" : "vi_VN",
      title: summary?.headline ?? paper.title,
      description: paper.title,
    },
    twitter: { card: "summary_large_image", title: summary?.headline ?? paper.title, description: paper.title },
  };
}

async function loadPaper({ slug, locale }: PaperViewProps) {
  const id = paperIdFromSlug(slug);
  if (!id) notFound();

  const user = await getAuthenticatedUser();
  const [paper, savedSummary, isRead, next] = await Promise.all([
    getPaper(id),
    getSavedPaperSummary(id, locale),
    user ? isArticleRead(user.id, id, "papers") : null,
    getNextPaper(id, locale),
  ]);
  if (!paper) notFound();
  return { paper, savedSummary, isRead, next, locale };
}

/** The paper shown over the list it was opened from. Reloading or sharing its address renders PaperView. */
export async function PaperSheetView(props: PaperViewProps) {
  return <PaperReader {...await loadPaper(props)} />;
}

/** The /papers/[slug] page, in either language. */
export async function PaperView(props: PaperViewProps) {
  const data = await loadPaper(props);
  const { paper, savedSummary, locale } = data;

  const organization = { "@type": "Organization", name: SITE_NAME, url: absoluteUrl("/") };
  const jsonLd = [
    breadcrumbJsonLd([
      { name: SITE_NAME, path: localePath("/", locale) },
      { name: translator(locale)("Paper AI", "AI papers"), path: localePath("/papers", locale) },
      { name: paper.title, path: paperPath(paper, locale) },
    ]),
    ...(savedSummary
      ? [
          {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: savedSummary.headline,
            image: [`${paperUrl(paper, locale)}/opengraph-image`],
            inLanguage: locale,
            datePublished: savedSummary.generated_at,
            mainEntityOfPage: paperUrl(paper, locale),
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
      <PaperReader {...data} />
    </main>
  );
}
