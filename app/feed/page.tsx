import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FeedClient } from "@/components/FeedClient";
import { isAdminEmail } from "@/lib/admin";
import { getReadArticleIds } from "@/lib/article-reads";
import { getFeedData } from "@/lib/feed";
import { getAuthenticatedUser } from "@/lib/supabase/auth-server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Intelligence feed",
  description: "Private live frontier AI intelligence feed.",
  robots: { index: false, follow: false },
};

export default async function FeedPage() {
  const user = await getAuthenticatedUser();
  if (!user) redirect("/login?next=/feed");

  const [feedData, readIds] = await Promise.all([getFeedData(), getReadArticleIds(user.id)]);

  return (
    <main className="feed-app">
      <FeedClient
        initialData={feedData}
        initialReadIds={readIds}
        email={user.email || "Member"}
        isAdmin={isAdminEmail(user.email)}
      />
    </main>
  );
}
