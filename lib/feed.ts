import "server-only";

import { CATEGORIES } from "@/lib/categories";
import { createSupabaseServerClient, hasSupabaseServerEnv } from "@/lib/supabase/server";
import type { Article, FeedData, Source, XQuote } from "@/lib/types";

const EMPTY_FEED: FeedData = {
  sources: [],
  categories: CATEGORIES,
  articles: [],
  articlesTotal: 0,
  xQuotes: [],
  lastCrawledAt: null,
  renderedAt: new Date().toISOString(),
  isConfigured: false,
};

export async function getFeedData(): Promise<FeedData> {
  const renderedAt = new Date().toISOString();

  if (!hasSupabaseServerEnv()) {
    return { ...EMPTY_FEED, renderedAt };
  }

  const supabase = createSupabaseServerClient();

  const [sourcesResult, articlesResult, xQuotesResult] = await Promise.all([
    supabase
      .from("sources")
      .select("*")
      .eq("is_active", true)
      .order("name", { ascending: true }),
    supabase
      .from("articles")
      .select("*", { count: "exact" })
      .order("published_at", { ascending: false, nullsFirst: false })
      .limit(80),
    supabase
      .from("x_quotes")
      .select("*")
      .order("posted_at", { ascending: false, nullsFirst: false })
      .limit(20),
  ]);

  if (sourcesResult.error) throw sourcesResult.error;
  if (articlesResult.error) throw articlesResult.error;
  if (xQuotesResult.error) throw xQuotesResult.error;

  const sources = (sourcesResult.data ?? []) as Source[];
  const articles = (articlesResult.data ?? []) as Article[];
  const xQuotes = (xQuotesResult.data ?? []) as XQuote[];
  const lastCrawledAt =
    sources
      .map((source) => source.last_crawled_at)
      .filter((value): value is string => Boolean(value))
      .sort()
      .at(-1) ?? null;

  return {
    sources,
    categories: CATEGORIES,
    articles,
    articlesTotal: articlesResult.count ?? articles.length,
    xQuotes,
    lastCrawledAt,
    renderedAt,
    isConfigured: true,
  };
}
