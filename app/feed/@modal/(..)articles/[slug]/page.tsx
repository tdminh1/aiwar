import { notFound } from "next/navigation";
import { ArticleReader } from "@/components/ArticleReader";
import { getSavedArticleSummary } from "@/lib/article-summary";
import { getArticlePageData } from "@/lib/articles";

// Shown over the feed when an article is opened from it. Reloading or sharing
// the URL renders app/articles/[slug]/page.tsx instead.
export default async function ArticleSheetPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getArticlePageData(slug);
  if (!data) notFound();

  return <ArticleReader data={data} savedSummary={await getSavedArticleSummary(data.article.id)} inSheet />;
}
