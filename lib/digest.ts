import "server-only";

import { cache } from "react";

import type { SupabaseClient } from "@supabase/supabase-js";

import { CATEGORIES } from "@/lib/categories";
import { requestToolOutput } from "@/lib/claude";
import type { Locale } from "@/lib/i18n";
import { createSupabaseServerClient, hasSupabaseServerEnv } from "@/lib/supabase/server";
import { getOrCreateTranslation, getTranslations } from "@/lib/translations";
import type {
  Article,
  ArticleCategory,
  Source,
  WeeklyDigest,
  WeeklyDigestCategoryDetail,
  WeeklyDigestCategorySummary,
  WeeklyDigestCover,
  WeeklyDigestDetail,
  WeeklyDigestIssue,
  WeeklyDigestSourceStat,
  WeeklyDigestSourceStats,
  WeeklyDigestStatus,
} from "@/lib/types";

const LLM_TIMEOUT_MS = 55_000;
const MAX_ARTICLES_PER_DIGEST = 200;
const TRANSLATION_TIMEOUT_MS = 40_000;
// Finished digests translated after each crawl; older ones follow in later runs.
const TRANSLATIONS_PER_RUN = 2;
const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_MS = 7 * DAY_MS;
// A newsletter that retells the week's news, so its stories would count twice.
const ROUNDUP_SOURCE_ID = "aiweekly";
const DIGEST_TOOL_NAME = "emit_weekly_digest";

export type DigestGenerationResult = {
  weekStart: string;
  weekEnd: string;
  slug: string;
  status: WeeklyDigestStatus;
  articlesConsidered: number;
  errorMessage?: string;
};

type DigestRow = {
  week_start: string;
  week_end: string;
  slug: string;
  overall_summary: string | null;
  category_summaries: Partial<Record<ArticleCategory, WeeklyDigestCategorySummary>> | null;
  cover: WeeklyDigestCover | null;
  source_stats: Record<string, WeeklyDigestSourceStats>;
  articles_considered: number;
  status: WeeklyDigestStatus;
  error_message: string | null;
  model: string | null;
  generated_at: string;
};

function startOfUtcDay(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

// ISO week: Monday is day 1 ... Sunday is day 7 (Date#getUTCDay() returns 0 for Sunday).
function mondayOfUtcWeek(date: Date) {
  const day = date.getUTCDay();
  const isoDay = day === 0 ? 7 : day;
  const monday = startOfUtcDay(date);
  monday.setUTCDate(monday.getUTCDate() - (isoDay - 1));
  return monday;
}

function slugFor(weekStart: Date) {
  return weekStart.toISOString().slice(0, 10);
}

/**
 * Resolves the [weekStart, weekEnd) window to summarize, in UTC.
 * - With no input: the most recently completed ISO week (Mon 00:00 UTC - Sun
 *   23:59:59.999 UTC), so a cron firing Monday morning summarizes the week
 *   that just ended.
 * - With a `weekStartInput` date: the ISO week (Mon-Sun) containing that
 *   date, for backfill or manual regeneration of a specific past week.
 */
export function resolveWeekRange(weekStartInput?: string | null) {
  if (weekStartInput) {
    const parsed = new Date(`${weekStartInput}T00:00:00.000Z`);
    if (Number.isNaN(parsed.getTime())) {
      throw new Error(`Invalid week_start: ${weekStartInput}`);
    }
    const weekStart = mondayOfUtcWeek(parsed);
    return { weekStart, weekEnd: new Date(weekStart.getTime() + WEEK_MS) };
  }

  const thisWeekStart = mondayOfUtcWeek(new Date());
  const weekStart = new Date(thisWeekStart.getTime() - WEEK_MS);
  return { weekStart, weekEnd: thisWeekStart };
}

function buildSourceStats(articles: Article[]) {
  const stats: Record<string, WeeklyDigestSourceStats> = {};
  for (const article of articles) {
    stats[article.source_id] = { count: (stats[article.source_id]?.count ?? 0) + 1 };
  }
  return stats;
}

function groupByCategory(articles: Article[]) {
  const grouped = new Map<ArticleCategory, Article[]>();
  for (const article of articles) {
    if (!article.category) continue;
    const bucket = grouped.get(article.category) ?? [];
    bucket.push(article);
    grouped.set(article.category, bucket);
  }
  return grouped;
}

type LlmSummaryResult = {
  overallSummary: string;
  categorySummaries: Partial<Record<ArticleCategory, string>>;
  cover: WeeklyDigestCover;
  model: string;
};

/**
 * Asks Claude once for the whole digest (cheaper and more consistent than one
 * call per category), through a tool call so the summary shape is reliable.
 *
 * The model is only ever shown the article rows actually crawled that week —
 * it is explicitly instructed not to introduce facts beyond them, and every
 * category summary stays linked (via `article_ids`) back to its source
 * articles so a reader can verify any claim against the original post.
 */
async function summarizeWeek(
  articlesByCategory: Map<ArticleCategory, Article[]>,
  sourceNameById: Map<string, string>,
): Promise<LlmSummaryResult> {
  const categoryLabelById = new Map(CATEGORIES.map((category) => [category.id, category.name]));

  const categoryPayload = [...articlesByCategory.entries()].map(([category, bucket]) => ({
    category,
    label: categoryLabelById.get(category) ?? category,
    articles: bucket.map((article) => ({
      title: article.title,
      excerpt: article.excerpt?.slice(0, 300) ?? null,
      source: sourceNameById.get(article.source_id) ?? article.source_id,
      url: article.url,
      published_at: article.published_at,
    })),
  }));

  const categoryProperties: Record<string, { type: "string"; description: string }> = {};
  for (const { category, label } of categoryPayload) {
    categoryProperties[category] = {
      type: "string",
      description: `2-4 sentence Vietnamese recap for the "${label}" category, grounded only in the given articles for that category.`,
    };
  }

  const { output, model } = await requestToolOutput({
    toolName: DIGEST_TOOL_NAME,
    toolDescription: "Emit the structured weekly AI digest.",
    // Vietnamese takes noticeably more tokens than English for the same text.
    maxTokens: 4000,
    timeoutMs: LLM_TIMEOUT_MS,
    system: [
      "You write factual weekly recaps for AI War, a site that tracks OpenAI, Anthropic, and Google DeepMind.",
      "You will be given the ONLY facts you may use: a JSON list of articles actually published this week, grouped by category.",
      "Never invent facts, numbers, dates, or claims that are not present in the given article titles or excerpts.",
      "If a category has few articles, keep its summary short rather than padding it.",
      "Write in a neutral, editorial tone. No marketing language, no exclamation points.",
      "Write every summary in natural, fluent Vietnamese, even though the articles are in English.",
      "Keep company, product, model, and people names, plus common AI terms (agent, benchmark, alignment, token), in their original form.",
      "Use Vietnamese number formatting (100.000; 1,5 tỷ USD), but never alter version numbers such as GPT-5.6.",
    ].join(" "),
    user:
      `Here is this week's crawled article data, grouped by category:\n\n${JSON.stringify(categoryPayload, null, 2)}` +
      `\n\nCall ${DIGEST_TOOL_NAME} with your recap.`,
    properties: {
      overall_summary: {
        type: "string",
        description:
          "3-6 sentence overall recap, in Vietnamese, of the week across OpenAI, Anthropic, and Google DeepMind, grounded only in the given articles.",
      },
      headline_vi: {
        type: "string",
        description:
          "Front-page newspaper headline, in Vietnamese, for the single most important article of the week. At most 65 characters, sentence case, no final period. State what happened; claim nothing the article does not say.",
      },
      headline_en: { type: "string", description: "The same headline in English, sentence case." },
      headline_url: { type: "string", description: "The url of the article the headline is about, copied exactly." },
      categories: {
        type: "object",
        properties: categoryProperties,
        required: Object.keys(categoryProperties),
        additionalProperties: false,
      },
    },
  });

  const input = output as {
    overall_summary?: string;
    headline_vi?: string;
    headline_en?: string;
    headline_url?: string;
    categories?: Partial<Record<ArticleCategory, string>>;
  };
  if (!input.overall_summary || !input.headline_vi || !input.headline_en || !input.categories) {
    throw new Error("Claude's answer is missing overall_summary, a headline, or categories.");
  }

  const lead = [...articlesByCategory.values()].flat().find((article) => article.url === input.headline_url);
  return {
    overallSummary: input.overall_summary,
    categorySummaries: input.categories,
    cover: { article_id: lead?.id ?? null, headline: { vi: input.headline_vi.trim(), en: input.headline_en.trim() } },
    model,
  };
}

async function upsertDigest(supabase: SupabaseClient, row: DigestRow) {
  const { error } = await supabase.from("weekly_digests").upsert(row, { onConflict: "week_start" });
  if (error) throw error;
}

/**
 * Generates (or regenerates) the weekly digest for one ISO week and upserts
 * it into `weekly_digests`. Safe to call repeatedly for the same week
 * (upserts on `week_start`, never duplicates). A generation failure is
 * recorded on that week's row with `status: "failed"` instead of throwing
 * past this function, so callers (the cron route, a manual trigger) don't
 * need special-case handling and other weeks' rows are left untouched.
 */
export async function generateWeeklyDigest(options?: { weekStart?: string | null }): Promise<DigestGenerationResult> {
  if (!hasSupabaseServerEnv()) {
    throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.");
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error("Missing ANTHROPIC_API_KEY.");
  }

  const { weekStart, weekEnd } = resolveWeekRange(options?.weekStart);
  const weekStartStr = weekStart.toISOString().slice(0, 10);
  const weekEndStr = new Date(weekEnd.getTime() - DAY_MS).toISOString().slice(0, 10);
  const slug = slugFor(weekStart);
  const supabase = createSupabaseServerClient();

  const [articlesResult, sourcesResult] = await Promise.all([
    supabase
      .from("articles")
      .select("*")
      .gte("published_at", weekStart.toISOString())
      .lt("published_at", weekEnd.toISOString())
      .neq("source_id", ROUNDUP_SOURCE_ID)
      .order("published_at", { ascending: true })
      .limit(MAX_ARTICLES_PER_DIGEST),
    supabase.from("sources").select("id, name"),
  ]);

  if (articlesResult.error) throw articlesResult.error;
  if (sourcesResult.error) throw sourcesResult.error;

  const articles = (articlesResult.data ?? []) as Article[];
  const sources = (sourcesResult.data ?? []) as Pick<Source, "id" | "name">[];
  const sourceNameById = new Map(sources.map((source) => [source.id, source.name]));
  const sourceStats = buildSourceStats(articles);

  if (articles.length === 0) {
    await upsertDigest(supabase, {
      week_start: weekStartStr,
      week_end: weekEndStr,
      slug,
      overall_summary: "Tuần này không thu thập được bài viết nào từ OpenAI, Anthropic hoặc Google DeepMind.",
      category_summaries: {},
      cover: null,
      source_stats: sourceStats,
      articles_considered: 0,
      status: "success",
      error_message: null,
      model: null,
      generated_at: new Date().toISOString(),
    });
    return { weekStart: weekStartStr, weekEnd: weekEndStr, slug, status: "success", articlesConsidered: 0 };
  }

  const articlesByCategory = groupByCategory(articles);

  try {
    const { overallSummary, categorySummaries, cover, model } = await summarizeWeek(articlesByCategory, sourceNameById);

    const categorySummariesRecord: Partial<Record<ArticleCategory, WeeklyDigestCategorySummary>> = {};
    for (const [category, bucket] of articlesByCategory) {
      categorySummariesRecord[category] = {
        summary: categorySummaries[category] ?? "",
        article_ids: bucket.map((article) => article.id),
      };
    }

    await upsertDigest(supabase, {
      week_start: weekStartStr,
      week_end: weekEndStr,
      slug,
      overall_summary: overallSummary,
      category_summaries: categorySummariesRecord,
      cover,
      source_stats: sourceStats,
      articles_considered: articles.length,
      status: "success",
      error_message: null,
      model,
      generated_at: new Date().toISOString(),
    });

    return { weekStart: weekStartStr, weekEnd: weekEndStr, slug, status: "success", articlesConsidered: articles.length };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);

    await upsertDigest(supabase, {
      week_start: weekStartStr,
      week_end: weekEndStr,
      slug,
      overall_summary: null,
      category_summaries: null,
      cover: null,
      source_stats: sourceStats,
      articles_considered: articles.length,
      status: "failed",
      error_message: message,
      model: null,
      generated_at: new Date().toISOString(),
    });

    return {
      weekStart: weekStartStr,
      weekEnd: weekEndStr,
      slug,
      status: "failed",
      articlesConsidered: articles.length,
      errorMessage: message,
    };
  }
}

// ---------------------------------------------------------------------------
// Read side: page data loaders for /digest, /digest/[slug], and the digest
// panel's API routes (app/api/digests/**). These never touch the Claude API —
// they only read what generateWeeklyDigest() already wrote to
// weekly_digests. See lib/digest-format.ts for the client-safe date
// formatter shared with components/DigestPanel.tsx.
// ---------------------------------------------------------------------------

const WEEK_START_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export async function getLatestWeeklyDigest() {
  if (!hasSupabaseServerEnv()) return null;

  const { data, error } = await createSupabaseServerClient()
    .from("weekly_digests")
    .select("*")
    .eq("status", "success")
    .order("week_start", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error || !data) return null;
  return data as WeeklyDigest;
}

/** Texts of a digest as flat fields: "overall" and one per category. */
function digestTexts(digest: WeeklyDigest) {
  const texts: Record<string, string> = { overall: digest.overall_summary ?? "" };
  for (const [category, entry] of Object.entries(digest.category_summaries ?? {})) texts[category] = entry.summary;
  return texts;
}

/** Swaps in the English texts. A digest that is not translated yet stays Vietnamese and says so. */
async function digestsIn(locale: Locale, digests: WeeklyDigest[]): Promise<WeeklyDigest[]> {
  if (locale === "vi") return digests;

  const translations = await getTranslations<Record<string, string>>("digest", digests);
  return digests.map((digest) => {
    const texts = translations.get(digest.id);
    if (!texts) return digest;
    return {
      ...digest,
      text_locale: "en",
      overall_summary: texts.overall,
      category_summaries:
        digest.category_summaries &&
        Object.fromEntries(
          Object.entries(digest.category_summaries).map(([category, entry]) => [
            category,
            { ...entry, summary: texts[category] ?? "" },
          ]),
        ),
    };
  });
}

/** Translates the newest finished digests that have no English version yet. Runs after each crawl. */
export async function translateNewDigests() {
  const digests = (await getWeeklyDigestList("vi")).filter((digest) => digest.status === "success");
  const translations = await getTranslations("digest", digests);
  const pending = digests.filter((digest) => !translations.has(digest.id)).slice(0, TRANSLATIONS_PER_RUN);

  const results = await Promise.allSettled(
    pending.map((digest) =>
      getOrCreateTranslation("digest", digest, digestTexts(digest), `AI news, week of ${digest.week_start}`, TRANSLATION_TIMEOUT_MS),
    ),
  );
  results.forEach((result, index) => {
    if (result.status === "rejected") {
      console.error(`Could not translate the digest of ${pending[index].week_start}:`, result.reason);
    }
  });
  const failed = results.filter((result) => result.status === "rejected").length;
  return { created: results.length - failed, failed };
}

export async function getWeeklyDigestList(locale: Locale, limit = 52) {
  if (!hasSupabaseServerEnv()) return [];

  const { data, error } = await createSupabaseServerClient()
    .from("weekly_digests")
    .select("*")
    .order("week_start", { ascending: false })
    .limit(limit);

  // Public pages are cached: failing keeps the last good copy instead of saving an empty one.
  if (error) throw error;
  return digestsIn(locale, (data ?? []) as WeeklyDigest[]);
}

/** The article a digest's front page is about; the first one for a digest without a headline. */
export function leadArticleId(digest: WeeklyDigest) {
  if (digest.cover) return digest.cover.article_id;
  return Object.values(digest.category_summaries ?? {})[0]?.article_ids[0] ?? null;
}

/** Finished digests with the article on their front page, newest first. */
export async function getDigestIssues(locale: Locale): Promise<WeeklyDigestIssue[]> {
  const digests = (await getWeeklyDigestList(locale)).filter((digest) => digest.status === "success");
  const ids = digests.map(leadArticleId).filter((id) => id !== null);
  if (!ids.length) return digests.map((digest) => ({ digest, lead: null }));

  const { data, error } = await createSupabaseServerClient()
    .from("articles")
    .select("id, title, url, thumbnail_url, source_id")
    .in("id", ids);
  if (error) throw error;

  const articles = new Map((data ?? []).map((article) => [article.id, article]));
  return digests.map((digest) => ({ digest, lead: articles.get(leadArticleId(digest)) ?? null }));
}

/** The finished digests just before and after a week. */
export async function getDigestNeighbors(weekStart: string) {
  const digests = (await getWeeklyDigestList("vi")).filter((digest) => digest.status === "success");
  return {
    newer: digests.findLast((digest) => digest.week_start > weekStart) ?? null,
    older: digests.find((digest) => digest.week_start < weekStart) ?? null,
  };
}

// Cached per request: the page and its metadata both need it.
export const getWeeklyDigestPageData = cache(async (slug: string, locale: Locale): Promise<WeeklyDigestDetail | null> => {
  if (!hasSupabaseServerEnv() || !WEEK_START_PATTERN.test(slug)) return null;

  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase.from("weekly_digests").select("*").eq("week_start", slug).maybeSingle();
  // 22007 and 22008: the address is not a real date, such as 2026-13-45.
  if (error?.code === "22007" || error?.code === "22008") return null;
  if (error) throw error;
  if (!data) return null;

  const [digest] = await digestsIn(locale, [data as WeeklyDigest]);
  const articleIds = Object.values(digest.category_summaries ?? {}).flatMap((entry) => entry.article_ids);
  const sourceIds = Object.keys(digest.source_stats ?? {});

  const [articlesResult, sourcesResult] = await Promise.all([
    articleIds.length
      ? supabase.from("articles").select("*").in("id", articleIds)
      : Promise.resolve({ data: [] as Article[], error: null }),
    sourceIds.length
      ? supabase.from("sources").select("id, name, color, logo_path").in("id", sourceIds)
      : Promise.resolve({ data: [] as Source[], error: null }),
  ]);
  if (articlesResult.error) throw articlesResult.error;
  if (sourcesResult.error) throw sourcesResult.error;

  const articlesById = new Map(((articlesResult.data ?? []) as Article[]).map((article) => [article.id, article]));
  const sourceById = new Map(
    ((sourcesResult.data ?? []) as Pick<Source, "id" | "name" | "color" | "logo_path">[]).map((source) => [
      source.id,
      source,
    ]),
  );

  const categories: WeeklyDigestCategoryDetail[] = [];
  for (const option of CATEGORIES) {
    if (option.id === "all") continue;
    const entry = digest.category_summaries?.[option.id];
    if (!entry) continue;

    const categoryArticles = entry.article_ids
      .map((id) => articlesById.get(id))
      .filter((article): article is Article => Boolean(article))
      .sort((a, b) => new Date(b.published_at ?? 0).getTime() - new Date(a.published_at ?? 0).getTime());
    if (!categoryArticles.length) continue;

    categories.push({ category: option.id, summary: entry.summary, articles: categoryArticles });
  }

  const sourceStats: WeeklyDigestSourceStat[] = Object.entries(digest.source_stats ?? {})
    .map(([sourceId, stat]) => {
      const source = sourceById.get(sourceId);
      return source ? { source, count: stat.count } : null;
    })
    .filter((item): item is WeeklyDigestSourceStat => Boolean(item))
    .sort((a, b) => b.count - a.count);

  return { digest, sourceStats, categories };
});
