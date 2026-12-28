export type ArticleCategory =
  | "announcements"
  | "models"
  | "research"
  | "product"
  | "safety"
  | "science"
  | "policy"
  | "company";

export type Source = {
  id: string;
  name: string;
  domain: string;
  color: string;
  logo_path: string | null;
  feed_url?: string | null;
  is_active: boolean;
  last_crawled_at: string | null;
  created_at: string;
};

export type Article = {
  id: string;
  title: string;
  excerpt: string | null;
  url: string;
  source_id: string;
  source_domain: string | null;
  author: string | null;
  category: ArticleCategory | null;
  thumbnail_url: string | null;
  hero_variant: string | null;
  read_minutes: number | null;
  published_at: string | null;
  crawled_at: string;
  created_at: string;
  view_count?: number;
};

/** Summary shown on the article page: written in Vietnamese (lib/article-summary.ts), translated to English. */
export type ArticleSummary = {
  summary: string;
  key_points: string[];
  /** "excerpt" when the full article could not be read. */
  basis: "full" | "excerpt";
  generated_at: string;
};

export type Topic = {
  id: string;
  name: string;
  slug?: string | null;
  summary?: string | null;
  key_points?: string[] | null;
  trend_score: number;
  updated_at?: string | null;
  last_activity_at?: string | null;
  created_at: string;
};

// Tweets crawled from a configured list of X handles (lib/x-quotes-config.ts)
// via lib/x-quotes.ts — replaces the retired reader-submitted quote wall.
export type XQuote = {
  id: string;
  tweet_id: string;
  author_handle: string;
  author_name: string | null;
  author_avatar_url: string | null;
  text: string;
  tweet_url: string;
  posted_at: string | null;
  crawled_at: string;
  created_at: string;
};

export type CategoryOption = {
  id: "all" | ArticleCategory;
  name: string;
};

export type WeeklyDigestStatus = "success" | "partial" | "failed";

export type WeeklyDigestCategorySummary = {
  summary: string;
  article_ids: string[];
};

export type WeeklyDigestSourceStats = {
  count: number;
};

/** Front page of a digest: its headline and the article the headline is about. */
export type WeeklyDigestCover = {
  article_id: string | null;
  headline: { vi: string; en: string };
};

export type WeeklyDigest = {
  id: string;
  week_start: string;
  week_end: string;
  slug: string | null;
  overall_summary: string | null;
  category_summaries: Partial<Record<ArticleCategory, WeeklyDigestCategorySummary>> | null;
  cover?: WeeklyDigestCover | null;
  source_stats: Record<string, WeeklyDigestSourceStats> | null;
  articles_considered: number;
  status: WeeklyDigestStatus;
  error_message: string | null;
  model: string | null;
  generated_at: string;
  created_at: string;
  /** "en" once the summaries have been replaced by their English version. */
  text_locale?: "en";
};

// Display-ready shapes for a single digest's detail view (list of underlying
// articles per category, resolved source metadata) — shared between the
// server-rendered /digest/[slug] page and the client-fetched digest panel
// (components/DigestPanel.tsx via /api/digests/[slug]), so this file must
// stay free of "server-only" imports.
export type WeeklyDigestCategoryDetail = {
  category: ArticleCategory;
  summary: string;
  articles: Article[];
};

export type WeeklyDigestSourceStat = {
  source: Pick<Source, "id" | "name" | "color" | "logo_path">;
  count: number;
};

/** A digest as shown on the newsstand (/digest). */
export type WeeklyDigestIssue = {
  digest: WeeklyDigest;
  lead: Pick<Article, "id" | "title" | "url" | "thumbnail_url" | "source_id"> | null;
};

export type WeeklyDigestDetail = {
  digest: WeeklyDigest;
  sourceStats: WeeklyDigestSourceStat[];
  categories: WeeklyDigestCategoryDetail[];
};

export type FeedData = {
  sources: Source[];
  categories: CategoryOption[];
  articles: Article[];
  articlesTotal: number;
  xQuotes: XQuote[];
  lastCrawledAt: string | null;
  renderedAt: string;
  isConfigured: boolean;
};

export type Paper = {
  id: string;
  url: string;
  arxiv_id: string | null;
  title: string;
  authors: string[];
  abstract: string | null;
  pdf_url: string | null;
  /** First and last day of the weekly list the paper was featured in, and its place there. Null for a paper in no list. */
  week_start: string | null;
  week_end: string | null;
  rank: number | null;
  published_at: string | null;
  /** Slugs from lib/dair-topics.ts, the main topic first. Empty until the paper has been sorted. */
  topics: string[];
};

export type PaperListItem = Paper & {
  /** One-line takeaway in the reader's language, once there is one. */
  headline: string | null;
  /** The problem it addresses, from the same summary. */
  problem: string | null;
};

/** The paper offered at the end of another one. */
export type NextPaper = Pick<Paper, "id" | "title" | "rank"> & { headline: string | null };

/** Reading guide shown on the paper page: written in Vietnamese (lib/paper-summary.ts), translated to English. */
export type PaperSummary = {
  headline: string;
  problem: string;
  approach: string;
  results: string[];
  limitations: string;
  significance: string;
  /** "abstract" when the full paper could not be read. */
  basis: "full" | "abstract";
  generated_at: string;
};
