import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PaperReader } from "@/components/PaperReader";
import { isArticleRead } from "@/lib/article-reads";
import { getSavedPaperSummary } from "@/lib/paper-summary";
import { getPaper } from "@/lib/papers";
import { paperIdFromSlug } from "@/lib/routing";
import { getAuthenticatedUser } from "@/lib/supabase/auth-server";

type PaperPageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PaperPageProps): Promise<Metadata> {
  const paper = await getPaper(paperIdFromSlug((await params).slug));
  return { title: paper?.title, robots: { index: false, follow: false } };
}

export default async function PaperPage({ params }: PaperPageProps) {
  const id = paperIdFromSlug((await params).slug);
  const [paper, user] = await Promise.all([getPaper(id), getAuthenticatedUser()]);
  if (!paper) notFound();

  const [savedSummary, isRead] = await Promise.all([
    getSavedPaperSummary(paper.id),
    isArticleRead(user?.id, paper.id, "papers"),
  ]);
  return (
    <main>
      <PaperReader paper={paper} savedSummary={savedSummary} isRead={isRead} />
    </main>
  );
}
