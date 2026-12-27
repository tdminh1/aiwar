import { notFound } from "next/navigation";
import { PaperReader } from "@/components/PaperReader";
import { isArticleRead } from "@/lib/article-reads";
import { getSavedPaperSummary } from "@/lib/paper-summary";
import { getNextPaper, getPaper } from "@/lib/papers";
import { paperIdFromSlug } from "@/lib/routing";
import { getLocale } from "@/lib/locale";
import { getAuthenticatedUser } from "@/lib/supabase/auth-server";

// Shown over the list when a paper is opened from it. Reloading or sharing the
// URL renders app/papers/[slug]/page.tsx instead.
export default async function PaperSheetPage({ params }: { params: Promise<{ slug: string }> }) {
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

  return <PaperReader paper={paper} savedSummary={savedSummary} isRead={isRead} next={next} locale={locale} />;
}
