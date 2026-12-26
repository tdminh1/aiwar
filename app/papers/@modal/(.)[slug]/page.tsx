import { notFound } from "next/navigation";
import { PaperReader } from "@/components/PaperReader";
import { isArticleRead } from "@/lib/article-reads";
import { getSavedPaperSummary } from "@/lib/paper-summary";
import { getPaper } from "@/lib/papers";
import { paperIdFromSlug } from "@/lib/routing";
import { getAuthenticatedUser } from "@/lib/supabase/auth-server";

// Shown over the list when a paper is opened from it. Reloading or sharing the
// URL renders app/papers/[slug]/page.tsx instead.
export default async function PaperSheetPage({ params }: { params: Promise<{ slug: string }> }) {
  const id = paperIdFromSlug((await params).slug);
  const [paper, user] = await Promise.all([getPaper(id), getAuthenticatedUser()]);
  if (!paper) notFound();

  const [savedSummary, isRead] = await Promise.all([
    getSavedPaperSummary(paper.id),
    isArticleRead(user?.id, paper.id, "papers"),
  ]);
  return <PaperReader paper={paper} savedSummary={savedSummary} isRead={isRead} />;
}
