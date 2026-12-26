import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PapersClient } from "@/components/PapersClient";
import { getReadArticleIds } from "@/lib/article-reads";
import { getPapers } from "@/lib/papers";
import { getAuthenticatedUser } from "@/lib/supabase/auth-server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "AI papers",
  description: "Top AI papers of each week with Vietnamese reading guides.",
  robots: { index: false, follow: false },
};

export default async function PapersPage() {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login?next=/papers");

  const [{ papers, failed }, readIds] = await Promise.all([getPapers(), getReadArticleIds(user.id, "papers")]);

  return (
    <main className="feed-app">
      <PapersClient papers={papers} failed={failed} initialReadIds={readIds} email={user.email || "Member"} />
    </main>
  );
}
