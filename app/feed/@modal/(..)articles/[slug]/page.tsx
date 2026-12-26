import { notFound } from "next/navigation";
import { ArticleReader } from "@/components/ArticleReader";
import { isArticleRead } from "@/lib/article-reads";
import { getSavedArticleSummary } from "@/lib/article-summary";
import { getArticlePageData } from "@/lib/articles";
import { getAuthenticatedUser } from "@/lib/supabase/auth-server";

// Shown over the feed when an article is opened from it. Reloading or sharing
// the URL renders app/articles/[slug]/page.tsx instead.
export default async function ArticleSheetPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [data, user] = await Promise.all([getArticlePageData(slug), getAuthenticatedUser()]);
  if (!data) notFound();

  const [savedSummary, isRead] = await Promise.all([
    getSavedArticleSummary(data.article.id),
    isArticleRead(user?.id, data.article.id),
  ]);
  return <ArticleReader data={data} savedSummary={savedSummary} isRead={isRead} inSheet />;
}
