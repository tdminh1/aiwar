import { notFound } from "next/navigation";
import { ArticleReader } from "@/components/ArticleReader";
import { isArticleRead } from "@/lib/article-reads";
import { getSavedArticleSummary } from "@/lib/article-summary";
import { articleIdFromSlug, getArticlePageData } from "@/lib/articles";
import { getLocale } from "@/lib/locale";
import { getAuthenticatedUser } from "@/lib/supabase/auth-server";

// Shown over the feed when an article is opened from it. Reloading or sharing
// the URL renders app/articles/[slug]/page.tsx instead.
export default async function ArticleSheetPage({ params }: { params: Promise<{ slug: string }> }) {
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

  return <ArticleReader data={data} savedSummary={savedSummary} isRead={isRead} locale={locale} inSheet />;
}
