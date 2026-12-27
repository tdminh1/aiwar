import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleReader } from "@/components/ArticleReader";
import { isArticleRead } from "@/lib/article-reads";
import { getSavedArticleSummary } from "@/lib/article-summary";
import {
  articleIdFromSlug,
  articleJsonLd,
  articlePath,
  articleSeoSummary,
  articleUrl,
  getArticlePageData,
} from "@/lib/articles";
import { breadcrumbJsonLd, compactText, organizationJsonLd, SITE_NAME } from "@/lib/seo";
import { getLocale } from "@/lib/locale";
import { getAuthenticatedUser } from "@/lib/supabase/auth-server";

type ArticlePageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export const revalidate = 300;

export async function generateMetadata({ params }: ArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await getArticlePageData(slug);
  if (!data) return {};

  const { article } = data;
  const description = compactText(article.excerpt || articleSeoSummary(article), 160);
  const url = articleUrl(article);
  const image = article.thumbnail_url || `/articles/${slug}/opengraph-image`;

  return {
    title: article.title,
    description,
    alternates: {
      canonical: articlePath(article),
    },
    openGraph: {
      type: "article",
      url,
      siteName: SITE_NAME,
      title: article.title,
      description,
      publishedTime: article.published_at || undefined,
      modifiedTime: article.crawled_at || article.published_at || undefined,
      images: [
        {
          url: image,
          width: 1200,
          height: 630,
          alt: article.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: article.title,
      description,
      images: [image],
    },
  };
}

export default async function ArticlePage({ params }: ArticlePageProps) {
  const { slug } = await params;
  const id = articleIdFromSlug(slug);
  if (!id) notFound();

  const [user, locale] = await Promise.all([getAuthenticatedUser(), getLocale()]);
  const [data, savedSummary, isRead] = await Promise.all([
    getArticlePageData(slug),
    getSavedArticleSummary(id, locale),
    isArticleRead(user?.id, id),
  ]);
  if (!data) notFound();

  const { article } = data;
  const jsonLd = [
    organizationJsonLd(),
    breadcrumbJsonLd([
      { name: SITE_NAME, path: "/" },
      { name: "Feed", path: "/feed" },
      { name: article.title, path: articlePath(article) },
    ]),
    articleJsonLd(article),
  ];

  return (
    <main lang={locale}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <ArticleReader data={data} savedSummary={savedSummary} isRead={isRead} locale={locale} />
    </main>
  );
}
