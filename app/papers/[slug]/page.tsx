import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PaperReader } from "@/components/PaperReader";
import { isArticleRead } from "@/lib/article-reads";
import { getSavedPaperSummary } from "@/lib/paper-summary";
import { getNextPaper, getPaper } from "@/lib/papers";
import { paperIdFromSlug } from "@/lib/routing";
import { getAuthenticatedUser } from "@/lib/supabase/auth-server";

type PaperPageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PaperPageProps): Promise<Metadata> {
  const paper = await getPaper(paperIdFromSlug((await params).slug));
  return { title: paper?.title, robots: { index: false, follow: false } };
}

export default async function PaperPage({ params }: PaperPageProps) {
  const id = paperIdFromSlug((await params).slug);
  if (!id) notFound();

  const user = await getAuthenticatedUser();
  const [paper, savedSummary, isRead, next] = await Promise.all([
    getPaper(id),
    getSavedPaperSummary(id),
    isArticleRead(user?.id, id, "papers"),
    getNextPaper(id),
  ]);
  if (!paper) notFound();

  return (
    <main>
      <PaperReader paper={paper} savedSummary={savedSummary} isRead={isRead} next={next} />
    </main>
  );
}
