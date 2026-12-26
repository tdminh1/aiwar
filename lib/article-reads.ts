import "server-only";

import { createSupabaseServerClient, hasSupabaseServerEnv } from "@/lib/supabase/server";

// Supabase returns at most 1,000 rows per request; the most recent reads win.
const MAX_READS = 1000;

/** Ids of the articles a member has read. Empty on failure, so the feed still loads. */
export async function getReadArticleIds(userId: string): Promise<string[]> {
  if (!hasSupabaseServerEnv()) return [];

  const { data, error } = await createSupabaseServerClient()
    .from("article_reads")
    .select("article_id")
    .eq("user_id", userId)
    .order("read_at", { ascending: false })
    .limit(MAX_READS);

  if (error) {
    console.error("Could not load read articles:", error.message);
    return [];
  }
  return (data ?? []).map((row) => row.article_id as string);
}

export async function isArticleRead(userId: string | undefined, articleId: string): Promise<boolean> {
  if (!userId || !hasSupabaseServerEnv()) return false;

  const { data } = await createSupabaseServerClient()
    .from("article_reads")
    .select("article_id")
    .eq("user_id", userId)
    .eq("article_id", articleId)
    .maybeSingle();
  return Boolean(data);
}

export async function setArticleRead(userId: string, articleId: string, read: boolean) {
  const reads = createSupabaseServerClient().from("article_reads");
  const { error } = read
    ? await reads.upsert(
        { user_id: userId, article_id: articleId, read_at: new Date().toISOString() },
        { onConflict: "user_id,article_id" },
      )
    : await reads.delete().eq("user_id", userId).eq("article_id", articleId);

  if (error) throw error;
}
