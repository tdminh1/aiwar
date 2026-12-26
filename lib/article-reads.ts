import "server-only";

import { createSupabaseServerClient, hasSupabaseServerEnv } from "@/lib/supabase/server";

// Supabase returns at most 1,000 rows per request; the most recent reads win.
const MAX_READS = 1000;

const READS = {
  articles: { table: "article_reads", column: "article_id" },
  papers: { table: "paper_reads", column: "paper_id" },
} as const;

export type ReadKind = keyof typeof READS;

/** Ids of the articles (or papers) a member has read. Empty on failure, so the feed still loads. */
export async function getReadArticleIds(userId: string, kind: ReadKind = "articles"): Promise<string[]> {
  if (!hasSupabaseServerEnv()) return [];
  const { table, column } = READS[kind];

  const { data, error } = await createSupabaseServerClient()
    .from(table)
    .select(column)
    .eq("user_id", userId)
    .order("read_at", { ascending: false })
    .limit(MAX_READS);

  if (error) {
    console.error(`Could not load read ${kind}:`, error.message);
    return [];
  }
  return ((data ?? []) as unknown as Record<string, string>[]).map((row) => row[column]);
}

export async function isArticleRead(
  userId: string | undefined,
  id: string,
  kind: ReadKind = "articles",
): Promise<boolean> {
  if (!userId || !hasSupabaseServerEnv()) return false;
  const { table, column } = READS[kind];

  const { data } = await createSupabaseServerClient()
    .from(table)
    .select(column)
    .eq("user_id", userId)
    .eq(column, id)
    .maybeSingle();
  return Boolean(data);
}

export async function setArticleRead(userId: string, id: string, read: boolean, kind: ReadKind = "articles") {
  const { table, column } = READS[kind];
  const reads = createSupabaseServerClient().from(table);
  const { error } = read
    ? await reads.upsert(
        { user_id: userId, [column]: id, read_at: new Date().toISOString() },
        { onConflict: `user_id,${column}` },
      )
    : await reads.delete().eq("user_id", userId).eq(column, id);

  if (error) throw error;
}
