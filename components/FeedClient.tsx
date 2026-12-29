"use client";

import {
  Check,
  ChevronDown,
  ExternalLink,
  LayoutGrid,
  Plus,
  Rows3,
  Search,
  SearchX,
  SlidersHorizontal,
  X,
} from "lucide-react";
import Link from "next/link";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { ArticleArt } from "@/components/ArticleArt";
import { DigestPanel } from "@/components/DigestPanel";
import { FeedTopbar } from "@/components/FeedTopbar";
import { FeedTrail, ROW_IMAGE_SIZES } from "@/components/FeedTrail";
import { LaunchSite } from "@/components/LaunchSite";
import { useLocale } from "@/components/LocaleProvider";
import { useReadChanges } from "@/components/read-state";
import { SafeImage } from "@/components/SafeImage";
import { loginPathForCurrentPage } from "@/lib/auth-utils";
import { categoryName } from "@/lib/categories";
import { formatDate, type Locale, translator } from "@/lib/i18n";
import { articlePath } from "@/lib/routing";
import type { Article, CategoryOption, FeedData, Source, XQuote } from "@/lib/types";

type Filters = {
  category: string;
  sources: string[];
  search: string;
  datePreset: "24h" | "7d" | "30d" | "all";
  sort: "newest" | "popular";
};

type ActiveFilterPill = {
  k: string;
  label: string;
};

type WeekGroup = {
  key: string;
  label: string;
  articles: Article[];
};

type StoredFeedState = {
  filters: Filters;
  knownSources: string[];
  view: "list" | "grid";
  collapsedWeeks: Record<string, boolean>;
  unreadOnly: boolean;
};

const FEED_STATE_KEY = "aiwar.feed-state.v1";
const CARD_IMAGE_SIZES = "(max-width: 760px) 100vw, 360px";
const LEAD_IMAGE_SIZES = "(max-width: 760px) 100vw, 400px";

function redirectExpiredSession(response: Response) {
  if (response.status !== 401) return false;
  window.location.assign(loginPathForCurrentPage());
  return true;
}

function timeAgo(iso: string | null, now: Date, locale: Locale) {
  const t = translator(locale);
  if (!iso) return t("không rõ", "unknown");
  const diff = (now.getTime() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return t("vừa xong", "just now");
  const minutes = Math.floor(diff / 60);
  if (diff < 3600) return t(`${minutes} phút trước`, `${minutes}m ago`);
  const hours = Math.floor(diff / 3600);
  if (diff < 86400) return t(`${hours} giờ trước`, `${hours}h ago`);
  const d = Math.floor(diff / 86400);
  if (d < 7) return t(`${d} ngày trước`, `${d}d ago`);
  return formatDate(iso, locale, { year: false });
}

function weekStart(date: Date) {
  const out = new Date(date);
  out.setHours(0, 0, 0, 0);
  const day = out.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  out.setDate(out.getDate() + diff);
  return out;
}

function weekBucket(iso: string | null, now: Date, locale: Locale) {
  const t = translator(locale);
  const undated = { key: "undated", label: t("Không rõ ngày", "Undated") };
  if (!iso) return undated;

  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return undated;

  const start = weekStart(date);
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  const currentWeekStart = weekStart(now);
  const previousWeekStart = new Date(currentWeekStart);
  previousWeekStart.setDate(previousWeekStart.getDate() - 7);

  let label = `${formatDate(start, locale, { year: false })} - ${formatDate(end, locale, { year: false })}`;
  if (start.getFullYear() !== now.getFullYear() || end.getFullYear() !== now.getFullYear()) {
    label += t(`/${end.getFullYear()}`, `, ${end.getFullYear()}`);
  }
  if (start.getTime() === currentWeekStart.getTime()) label = t("Tuần này", "This week");
  if (start.getTime() === previousWeekStart.getTime()) label = t("Tuần trước", "Last week");

  return {
    key: start.toISOString().slice(0, 10),
    label,
  };
}

function isWithinLastHours(iso: string | null, now: Date, hours: number) {
  if (!iso) return false;

  const value = new Date(iso);
  if (Number.isNaN(value.getTime())) return false;

  return value.getTime() >= now.getTime() - hours * 3600 * 1000 && value.getTime() <= now.getTime();
}

function sourceLogo(source: Source | undefined) {
  return source?.logo_path || "/assets/aiwar-logo-mark.png";
}

function SourceBadge({ sourceId, sources, size = 16 }: { sourceId: string; sources: Source[]; size?: number }) {
  const source = sources.find((item) => item.id === sourceId);
  if (!source) return null;

  return (
    <span className="src-mark" style={{ width: size, height: size }}>
      <img src={sourceLogo(source)} alt={source.name} />
    </span>
  );
}

function ArticlePicture({ article, sources, sizes, loading = "lazy" }: { article: Article; sources: Source[]; sizes: string; loading?: "eager" | "lazy" }) {
  return article.thumbnail_url ? (
    <SafeImage src={article.thumbnail_url} sizes={sizes} loading={loading} />
  ) : (
    <ArticleArt article={article} source={sources.find((item) => item.id === article.source_id)} />
  );
}

function ArticleMeta({
  article,
  sources,
  categories,
  now,
  read,
}: {
  article: Article;
  sources: Source[];
  categories: CategoryOption[];
  now: Date;
  read: boolean;
}) {
  const { locale, t } = useLocale();
  const source = sources.find((item) => item.id === article.source_id);
  const category = categories.find((item) => item.id === article.category);

  return (
    <div className="article-meta">
      <span className="src-chip">
        <SourceBadge sourceId={article.source_id} sources={sources} />
        {source?.name || t("Không rõ nguồn", "Unknown source")}
      </span>
      <span className="dot-sep">·</span>
      <span>{timeAgo(article.published_at, now, locale)}</span>
      {category ? (
        <>
          <span className="dot-sep">·</span>
          <span className="cat-chip">{categoryName(category.id, locale)}</span>
        </>
      ) : null}
      <span className="dot-sep">·</span>
      <span>{article.read_minutes || 4} {t("phút đọc", "min read")}</span>
      {read ? (
        <span className="read-mark">
          <Check size={12} strokeWidth={2.5} />
          {t("Đã đọc", "Read")}
        </span>
      ) : null}
    </div>
  );
}

/** The first article of the list, larger than the others. */
function LeadArticle({
  article,
  sources,
  categories,
  now,
  read,
}: {
  article: Article;
  sources: Source[];
  categories: CategoryOption[];
  now: Date;
  read: boolean;
}) {
  return (
    <Link className={`lead-article ${read ? "is-read" : ""}`} href={articlePath(article)} data-feed-article={article.id}>
      <div className="featured-thumb">
        <ArticlePicture article={article} sources={sources} sizes={LEAD_IMAGE_SIZES} loading="eager" />
      </div>
      <div className="lead-body">
        <ArticleMeta article={article} sources={sources} categories={categories} now={now} read={read} />
        <h2 className="featured-title" lang="en">{article.title}</h2>
        {article.excerpt ? <p className="featured-excerpt" lang="en">{article.excerpt}</p> : null}
      </div>
    </Link>
  );
}

function FeaturedArticleItem({
  article,
  sources,
  categories,
  now,
  read,
}: {
  article: Article;
  sources: Source[];
  categories: CategoryOption[];
  now: Date;
  read: boolean;
}) {
  return (
    <Link className={`featured-item ${read ? "is-read" : ""}`} href={articlePath(article)} data-feed-article={article.id}>
      <div className="featured-item-body">
        <ArticleMeta article={article} sources={sources} categories={categories} now={now} read={read} />
        <h2 className="featured-title" lang="en">{article.title}</h2>
        {article.excerpt ? <p className="featured-excerpt" lang="en">{article.excerpt}</p> : null}
      </div>
      <div className="featured-thumb">
        <ArticlePicture article={article} sources={sources} sizes={ROW_IMAGE_SIZES} />
      </div>
    </Link>
  );
}

function FeaturedSection({
  articles,
  sources,
  categories,
  now,
  isRead,
}: {
  articles: Article[];
  sources: Source[];
  categories: CategoryOption[];
  now: Date;
  isRead: (id: string) => boolean;
}) {
  const { t } = useLocale();
  if (!articles.length) return null;

  return (
    <section className="featured-section" aria-label={t("24 giờ qua", "Last 24 hours")}>
      <div className="featured-head">
        <span className="featured-label">
          <span className="dot" />
          {t("24 giờ qua", "Last 24h")}
        </span>
        <span className="featured-count">{articles.length}</span>
      </div>
      <div className="featured-list">
        {articles.map((article) => (
          <FeaturedArticleItem
            key={article.id}
            article={article}
            sources={sources}
            categories={categories}
            now={now}
            read={isRead(article.id)}
          />
        ))}
      </div>
    </section>
  );
}

function ArticleCard({
  article,
  sources,
  categories,
  now,
  read,
}: {
  article: Article;
  sources: Source[];
  categories: CategoryOption[];
  now: Date;
  read: boolean;
}) {
  return (
    <Link className={`article-card ${read ? "is-read" : ""}`} href={articlePath(article)} data-feed-article={article.id}>
      <div className="article-card-img">
        <ArticlePicture article={article} sources={sources} sizes={CARD_IMAGE_SIZES} />
      </div>
      <div className="article-card-body">
        <ArticleMeta article={article} sources={sources} categories={categories} now={now} read={read} />
        <h3 className="article-card-title" lang="en">{article.title}</h3>
        <p className="article-card-excerpt" lang="en">{article.excerpt}</p>
      </div>
    </Link>
  );
}

function ArticleRow({
  article,
  sources,
  categories,
  now,
  read,
}: {
  article: Article;
  sources: Source[];
  categories: CategoryOption[];
  now: Date;
  read: boolean;
}) {
  const { t } = useLocale();
  const source = sources.find((item) => item.id === article.source_id);

  return (
    <Link className={`article-row ${read ? "is-read" : ""}`} href={articlePath(article)} data-feed-article={article.id}>
      <div className="article-body">
        <ArticleMeta article={article} sources={sources} categories={categories} now={now} read={read} />
        <h3 className="article-title" lang="en">{article.title}</h3>
        <p className="article-excerpt" lang="en">{article.excerpt}</p>
        <div className="article-foot">
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <ExternalLink size={11} />
            {source?.domain || article.source_domain || t("nguồn", "source")}
          </span>
        </div>
      </div>
      <div className="article-thumb">
        <ArticlePicture article={article} sources={sources} sizes={ROW_IMAGE_SIZES} />
      </div>
    </Link>
  );
}

function LeftFilters({
  filters,
  setFilters,
  categories,
  articles,
}: {
  filters: Filters;
  setFilters: (filters: Filters) => void;
  categories: CategoryOption[];
  articles: Article[];
}) {
  const { locale, t } = useLocale();
  const counts = useMemo(() => {
    const out: Record<string, number> = { all: articles.length };
    categories.forEach((category) => {
      if (category.id !== "all") {
        out[category.id] = articles.filter((article) => article.category === category.id).length;
      }
    });
    return out;
  }, [articles, categories]);

  return (
    <>
      <div className="side-search">
        <span className="icon">
          <Search size={14} />
        </span>
        <input
          type="text"
          placeholder={t("Tìm trong feed...", "Search the feed...")}
          value={filters.search}
          onChange={(event) => setFilters({ ...filters, search: event.target.value })}
        />
      </div>

      <div className="side-section">
        <div className="eyebrow">{t("Danh mục", "Categories")}</div>
        <div className="filter-list">
          {categories.map((category) => (
            <button
              key={category.id}
              className={`filter-row ${filters.category === category.id ? "active" : ""}`}
              onClick={() => setFilters({ ...filters, category: category.id })}
            >
              <span>{categoryName(category.id, locale)}</span>
              <span className="count">{counts[category.id] || 0}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="side-section">
        <div className="eyebrow">{t("Thời gian", "Time range")}</div>
        <div className="date-presets">
          {[
            ["24h", t("24 giờ", "24h")],
            ["7d", t("7 ngày", "7d")],
            ["30d", t("30 ngày", "30d")],
            ["all", t("Tất cả", "All")],
          ].map(([id, label]) => (
            <button
              key={id}
              className={`date-preset ${filters.datePreset === id ? "active" : ""}`}
              onClick={() => setFilters({ ...filters, datePreset: id as Filters["datePreset"] })}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

const LOAD_MORE_LIMIT = 40;

function xQuoteAuthorLabel(quote: XQuote) {
  return quote.author_handle || "ai";
}

// Quotes are crawled from lib/x-quotes-config.ts's handle list (see
// /api/crawl-x-quotes) or added by an admin via the form below
// (/api/x-quotes/manual) — everyone else only views the list, isAdmin
// controls whether the add form renders at all.
function XQuoteWall({ initialQuotes, now, isAdmin }: { initialQuotes: XQuote[]; now: Date; isAdmin: boolean }) {
  const { locale, t } = useLocale();
  const [quotes, setQuotes] = useState<XQuote[]>(initialQuotes);
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const tweetUrl = url.trim();
    if (!tweetUrl || isSaving) return;

    setIsSaving(true);
    setError("");

    try {
      const response = await fetch("/api/x-quotes/manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: tweetUrl }),
      });
      if (redirectExpiredSession(response)) return;
      const payload = (await response.json().catch(() => null)) as { quote?: XQuote; error?: string } | null;

      if (!response.ok || !payload?.quote) {
        throw new Error(payload?.error || t("Chưa thêm được tweet.", "Could not add tweet."));
      }

      const savedQuote = payload.quote;
      setQuotes((items) => [savedQuote, ...items.filter((item) => item.id !== savedQuote.id)].slice(0, 20));
      setUrl("");
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Chưa thêm được tweet.", "Could not add tweet."));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="r-section quote-wall">
      <div className="r-head">
        <h3 className="r-title">{t("Tiếng nói AI trên X", "AI Voices on X")}</h3>
        {isAdmin ? (
          <button className="r-add" onClick={() => setOpen((value) => !value)} aria-label={t("Thêm tweet", "Add tweet")}>
            {open ? <X size={12} strokeWidth={2.5} /> : <Plus size={12} strokeWidth={2.5} />}
          </button>
        ) : null}
      </div>

      {isAdmin && open ? (
        <form className="quote-form" onSubmit={submit}>
          <input
            className="quote-name"
            type="url"
            placeholder={t("Dán link tweet (x.com/handle/status/...)", "Paste a tweet URL (x.com/handle/status/...)")}
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            maxLength={200}
          />
          <div className="quote-form-foot">
            <span className="quote-count">{error || t("Dùng oEmbed miễn phí của X, không tốn API credit", "Uses X's free oEmbed — no API credits spent")}</span>
            <button type="submit" disabled={!url.trim() || isSaving}>
              {isSaving ? t("Đang thêm", "Adding") : t("Thêm", "Add")}
            </button>
          </div>
        </form>
      ) : null}

      {quotes.length === 0 ? (
        <p className="quote-empty">{t("Chưa có tweet nào. Tweet mới sẽ xuất hiện sau lần cập nhật tới.", "No tweets yet. Check back after the next scheduled run.")}</p>
      ) : (
        <ul className="quote-list">
          {quotes.map((quote) => (
            <li key={quote.id} className="quote-card">
              <a className="quote-card-link" href={quote.tweet_url} target="_blank" rel="noopener noreferrer">
                <div className="quote-card-head">
                  <span className="quote-avatar x">
                    {quote.author_avatar_url ? (
                      <img src={quote.author_avatar_url} alt={quote.author_handle} />
                    ) : (
                      <span className="quote-avatar-fallback">𝕏</span>
                    )}
                  </span>
                  <span className="quote-card-who">
                    <strong>{quote.author_name || xQuoteAuthorLabel(quote)}</strong>
                    <span className="quote-card-handle">@{xQuoteAuthorLabel(quote)}</span>
                  </span>
                  {quote.posted_at ? <span className="quote-card-time">{timeAgo(quote.posted_at, now, locale)}</span> : null}
                </div>
                <p className="quote-card-body" lang="en">{quote.text}</p>
                <span className="quote-card-cta">
                  {t("Xem trên X", "View on X")}
                  <ExternalLink size={11} />
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function RightDiscovery({ xQuotes, now, isAdmin }: { xQuotes: XQuote[]; now: Date; isAdmin: boolean }) {
  return (
    <>
      <XQuoteWall initialQuotes={xQuotes} now={now} isAdmin={isAdmin} />
    </>
  );
}

export function FeedClient({
  initialData,
  initialReadIds,
  email,
  isAdmin,
}: {
  initialData: FeedData;
  initialReadIds: string[];
  email: string;
  isAdmin: boolean;
}) {
  const { locale, t } = useLocale();
  const initialNow = useMemo(() => new Date(initialData.renderedAt), [initialData.renderedAt]);
  const [articles, setArticles] = useState<Article[]>(initialData.articles);
  const [articlesTotal, setArticlesTotal] = useState(initialData.articlesTotal);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadMoreFailed, setLoadMoreFailed] = useState(false);
  const [collapsedWeeks, setCollapsedWeeks] = useState<Record<string, boolean>>({});
  const [view, setView] = useState<"list" | "grid">("list");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const readChanges = useReadChanges();
  const initiallyRead = useMemo(() => new Set(initialReadIds), [initialReadIds]);
  const isRead = useCallback((id: string) => readChanges.get(id) ?? initiallyRead.has(id), [readChanges, initiallyRead]);
  // "Unread" hides what was read when it was switched on. Articles read after
  // that stay in place, so closing one does not shift the list under the reader.
  const [readWhenFiltered, setReadWhenFiltered] = useState<ReadonlySet<string> | null>(null);
  const unreadOnly = readWhenFiltered !== null;
  const [hasRestoredFeedState, setHasRestoredFeedState] = useState(false);
  const [filters, setFilters] = useState<Filters>({
    category: "all",
    sources: initialData.sources.map((source) => source.id),
    search: "",
    datePreset: "all",
    sort: "newest",
  });

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      try {
        const raw = window.sessionStorage.getItem(FEED_STATE_KEY);
        if (!raw) return;

        const stored = JSON.parse(raw) as Partial<StoredFeedState>;
        const storedFilters = stored.filters;
        const sourceIds = initialData.sources.map((source) => source.id);
        const knownSources = new Set(stored.knownSources);

        if (storedFilters) {
          const sources = Array.isArray(storedFilters.sources)
            ? // A source added since this state was saved starts out visible.
              sourceIds.filter((id) => storedFilters.sources?.includes(id) || !knownSources.has(id))
            : sourceIds;
          const datePreset = ["24h", "7d", "30d", "all"].includes(storedFilters.datePreset)
            ? storedFilters.datePreset
            : "all";
          const sort = ["newest", "popular"].includes(storedFilters.sort) ? storedFilters.sort : "newest";
          const category = initialData.categories.find((item) => item.id === storedFilters.category)?.id || "all";

          setFilters({
            category,
            sources: sources.length ? sources : sourceIds,
            search: typeof storedFilters.search === "string" ? storedFilters.search.slice(0, 160) : "",
            datePreset,
            sort,
          });
        }
        if (stored.unreadOnly === true) setReadWhenFiltered(new Set(initialReadIds));
        if (stored.view === "list" || stored.view === "grid") setView(stored.view);
        if (stored.collapsedWeeks && typeof stored.collapsedWeeks === "object") {
          setCollapsedWeeks(
            Object.fromEntries(Object.entries(stored.collapsedWeeks).filter(([, value]) => typeof value === "boolean")),
          );
        }
      } catch {
        window.sessionStorage.removeItem(FEED_STATE_KEY);
      } finally {
        setHasRestoredFeedState(true);
      }
    });

    return () => window.cancelAnimationFrame(frame);
  }, [initialData.categories, initialData.sources, initialReadIds]);

  useEffect(() => {
    if (!hasRestoredFeedState) return;
    const knownSources = initialData.sources.map((source) => source.id);
    const state: StoredFeedState = { filters, knownSources, view, collapsedWeeks, unreadOnly };
    window.sessionStorage.setItem(FEED_STATE_KEY, JSON.stringify(state));
  }, [collapsedWeeks, filters, hasRestoredFeedState, initialData.sources, unreadOnly, view]);

  const filtered = useMemo(() => {
    let list = articles.slice();
    if (filters.category !== "all") list = list.filter((article) => article.category === filters.category);
    list = list.filter((article) => filters.sources.includes(article.source_id));
    if (readWhenFiltered) list = list.filter((article) => !(readWhenFiltered.has(article.id) && isRead(article.id)));
    if (filters.search.trim()) {
      const query = filters.search.toLowerCase();
      list = list.filter((article) =>
        [article.title, article.excerpt, article.author, article.source_domain]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(query),
      );
    }
    const presets = { "24h": 24, "7d": 24 * 7, "30d": 24 * 30 };
    if (filters.datePreset !== "all") {
      const cutoff = initialNow.getTime() - presets[filters.datePreset] * 3600 * 1000;
      list = list.filter((article) => article.published_at && new Date(article.published_at).getTime() >= cutoff);
    }
    list.sort((a, b) => {
      if (filters.sort === "popular") return (b.view_count || 0) - (a.view_count || 0);
      return new Date(b.published_at || 0).getTime() - new Date(a.published_at || 0).getTime();
    });
    return list;
  }, [filters, articles, initialNow, readWhenFiltered, isRead]);

  const shownIds = useMemo(() => new Set(filtered.map((article) => article.id)), [filtered]);
  const leadArticle = view === "list" ? filtered.at(0) : undefined;
  const featuredArticles = filtered.filter((article) => article !== leadArticle && isWithinLastHours(article.published_at, initialNow, 24));
  const featuredIds = new Set(featuredArticles.map((article) => article.id));
  const rest = filtered.filter((article) => article !== leadArticle && !featuredIds.has(article.id));
  const nextBatch = Math.min(LOAD_MORE_LIMIT, articlesTotal - articles.length);
  const hasMoreArticles = articles.length < articlesTotal;
  const displayedArticles = view === "grid" ? filtered : rest;
  const weekGroups = useMemo(() => {
    const groups = new Map<string, WeekGroup>();

    displayedArticles.forEach((article) => {
      const bucket = weekBucket(article.published_at, initialNow, locale);
      const group = groups.get(bucket.key) || { key: bucket.key, label: bucket.label, articles: [] };
      group.articles.push(article);
      groups.set(bucket.key, group);
    });

    return [...groups.values()];
  }, [displayedArticles, initialNow, locale]);
  const activeFilterPills: ActiveFilterPill[] = [];
  const selectedCategory = initialData.categories.find((category) => category.id === filters.category);
  if (filters.category !== "all" && selectedCategory) activeFilterPills.push({ k: "category", label: categoryName(selectedCategory.id, locale) });
  if (filters.sources.length < initialData.sources.length) {
    const names = initialData.sources.filter((source) => filters.sources.includes(source.id)).map((source) => source.name);
    activeFilterPills.push({ k: "source", label: t(`Chỉ ${names.join(", ")}`, `Only ${names.join(", ")}`) });
  }
  if (filters.search) activeFilterPills.push({ k: "search", label: `"${filters.search}"` });
  if (filters.datePreset !== "all") {
    const map = {
      "24h": t("24 giờ qua", "Last 24h"),
      "7d": t("7 ngày qua", "Last 7 days"),
      "30d": t("30 ngày qua", "Last 30 days"),
    };
    activeFilterPills.push({ k: "date", label: map[filters.datePreset] });
  }

  // The heading already names the selected category, so it gets no tag.
  const tagPills = activeFilterPills.filter((pill) => pill.k !== "category");

  /** The first choice shows that source alone; more can be added, and removing the last shows all again. */
  const chooseSource = (id: string) => {
    const all = initialData.sources.map((source) => source.id);
    const chosen = filters.sources.length === all.length ? [] : filters.sources;
    const next = chosen.includes(id) ? chosen.filter((item) => item !== id) : [...chosen, id];
    setFilters({ ...filters, sources: next.length ? next : all });
  };

  const clearFilter = (kind: string) => {
    if (kind === "source") setFilters({ ...filters, sources: initialData.sources.map((source) => source.id) });
    if (kind === "search") setFilters({ ...filters, search: "" });
    if (kind === "date") setFilters({ ...filters, datePreset: "all" });
  };

  function toggleUnreadOnly() {
    const readNow = articles.filter((article) => isRead(article.id)).map((article) => article.id);
    setReadWhenFiltered(unreadOnly ? null : new Set([...initialReadIds, ...readNow]));
  }

  const resetFilters = () => {
    setReadWhenFiltered(null);
    setFilters({
      category: "all",
      sources: initialData.sources.map((source) => source.id),
      search: "",
      datePreset: "all",
      sort: "newest",
    });
  };

  function toggleWeek(key: string) {
    setCollapsedWeeks((items) => ({ ...items, [key]: !items[key] }));
  }

  async function loadMoreArticles() {
    if (isLoadingMore || !hasMoreArticles) return;

    setIsLoadingMore(true);
    setLoadMoreFailed(false);

    try {
      const params = new URLSearchParams({
        offset: String(articles.length),
        limit: String(LOAD_MORE_LIMIT),
      });
      const response = await fetch(`/api/articles?${params}`, { cache: "no-store" });
      if (redirectExpiredSession(response)) return;
      const payload = (await response.json().catch(() => null)) as {
        articles?: Article[];
        total?: number;
        error?: string;
      } | null;

      if (!response.ok || !payload?.articles) {
        throw new Error(payload?.error || `Articles request failed with ${response.status}`);
      }

      setArticles((items) => {
        const seen = new Set(items.map((article) => article.id));
        return [...items, ...payload.articles!.filter((article) => !seen.has(article.id))];
      });
      if (typeof payload.total === "number") setArticlesTotal(payload.total);
    } catch (error) {
      console.error("Could not load articles:", error);
      setLoadMoreFailed(true);
    } finally {
      setIsLoadingMore(false);
    }
  }

  return (
    <>
    <FeedTopbar email={email}>
      <FeedTrail
        articles={filtered}
        sources={initialData.sources}
        layoutKey={`${view}:${JSON.stringify(collapsedWeeks)}`}
      />
    </FeedTopbar>
    <div className="shell feed-private-shell">
      {initialData.sources.length ? (
        <LaunchSite
          articles={articles}
          sources={initialData.sources}
          shownIds={shownIds}
          initialReadIds={initialReadIds}
          isRead={isRead}
          chosenSources={filters.sources}
          onChooseSource={chooseSource}
          now={initialNow}
        />
      ) : null}
      <div className="feed-shell">
        <aside className="left-side">
          <LeftFilters
            filters={filters}
            setFilters={setFilters}
            categories={initialData.categories}
            articles={articles}
          />
        </aside>

        <aside className="right-side">
          <RightDiscovery xQuotes={initialData.xQuotes} now={initialNow} isAdmin={isAdmin} />
        </aside>

        <main className="feed-col">
        <header className="feed-head">
          <div className="feed-head-title">
            <h1 className={filters.category !== "all" ? "is-filtered" : undefined}>
              {selectedCategory && filters.category !== "all" ? categoryName(selectedCategory.id, locale) : t("Tin AI mới nhất", "Intelligence feed")}
            </h1>
            <p>
              {activeFilterPills.length > 0 || unreadOnly
                ? t(`${filtered.length} trên ${articles.length} bài đã tải`, `${filtered.length} of ${articles.length} loaded articles`)
                : t(`${articles.length} trên ${articlesTotal} bài viết`, `${articles.length} of ${articlesTotal} articles`)}
              <span aria-hidden="true"> · </span>
              {t("Cập nhật", "Updated")}{" "}
              {timeAgo(initialData.lastCrawledAt || filtered[0]?.published_at || null, initialNow, locale)}
            </p>
          </div>
          <div className="feed-tools">
            <button className="mobile-filter-btn" onClick={() => setDrawerOpen(true)} aria-label={t("Bộ lọc", "Filters")}>
              <SlidersHorizontal size={14} />
              <span className="mobile-filter-label">{t("Bộ lọc", "Filters")}</span>
              {activeFilterPills.length > 0 ? <span className="filter-count">{activeFilterPills.length}</span> : null}
            </button>
            <button
              type="button"
              className={`unread-toggle ${unreadOnly ? "active" : ""}`}
              onClick={toggleUnreadOnly}
              aria-pressed={unreadOnly}
            >
              {t("Chưa đọc", "Unread")}
            </button>
            <DigestPanel />
            <div className="view-toggle">
              <button
                className={view === "list" ? "active" : ""}
                onClick={() => setView("list")}
                aria-label={t("Dạng danh sách", "List view")}
                aria-pressed={view === "list"}
              >
                <Rows3 size={14} />
              </button>
              <button
                className={view === "grid" ? "active" : ""}
                onClick={() => setView("grid")}
                aria-label={t("Dạng lưới", "Grid view")}
                aria-pressed={view === "grid"}
              >
                <LayoutGrid size={14} />
              </button>
            </div>
          </div>
        </header>

        {!initialData.isConfigured ? (
          <div className="empty">
            <SearchX size={28} style={{ color: "var(--mute)" }} />
            <h3>Supabase is not configured</h3>
            <p>Add `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`, run the SQL migration, then seed articles.</p>
          </div>
        ) : null}

        {tagPills.length > 0 ? (
          <div className="active-filters">
            {tagPills.map((pill, index) => (
              <span key={index} className="fp">
                {pill.label}
                <button onClick={() => clearFilter(pill.k)} aria-label={t("Bỏ bộ lọc", "Remove filter")}>
                  <X size={10} strokeWidth={3} />
                </button>
              </span>
            ))}
          </div>
        ) : null}

        {filtered.length === 0 ? (
          <div className="empty">
            <SearchX size={28} style={{ color: "var(--mute)" }} />
            <h3>{unreadOnly
                ? t("Không còn bài chưa đọc", "No unread articles here")
                : t("Không có bài nào khớp bộ lọc", "No articles match your filters")}</h3>
            <p>
              {unreadOnly
                ? t(
                    "Bạn đã đọc hết các bài khớp bộ lọc. Đặt lại bộ lọc để xem tất cả.",
                    "You have read everything that matches. Reset the filters to see it all.",
                  )
                : t(
                    "Hãy thử nới khoảng thời gian hoặc bật thêm nguồn.",
                    "Try widening the date range or enabling more sources.",
                  )}
            </p>
            <button className="btn" onClick={resetFilters}>
              {t("Đặt lại bộ lọc", "Reset filters")}
            </button>
          </div>
        ) : (
          <>
            {leadArticle ? (
              <LeadArticle
                article={leadArticle}
                sources={initialData.sources}
                categories={initialData.categories}
                now={initialNow}
                read={isRead(leadArticle.id)}
              />
            ) : null}
            {view === "list" ? (
              <FeaturedSection
                articles={featuredArticles}
                sources={initialData.sources}
                categories={initialData.categories}
                now={initialNow}
                isRead={isRead}
              />
            ) : null}
            <div className={view === "grid" ? "feed-grid-wrap" : "feed-list"}>
              {weekGroups.map((group) => {
                const collapsed = Boolean(collapsedWeeks[group.key]);

                return (
                  <section key={group.key} className={`week-section ${collapsed ? "collapsed" : ""}`}>
                    <button className="week-toggle" onClick={() => toggleWeek(group.key)} aria-expanded={!collapsed}>
                      <span className="label">{group.label}</span>
                      <span className="count">{group.articles.length}</span>
                      <ChevronDown size={14} className="chev" />
                    </button>
                    {!collapsed ? (
                      view === "grid" ? (
                        <div className="feed-grid">
                          {group.articles.map((article) => (
                            <ArticleCard
                              key={article.id}
                              article={article}
                              sources={initialData.sources}
                              categories={initialData.categories}
                              now={initialNow}
                              read={isRead(article.id)}
                            />
                          ))}
                        </div>
                      ) : (
                        group.articles.map((article) => (
                          <ArticleRow
                            key={article.id}
                            article={article}
                            sources={initialData.sources}
                            categories={initialData.categories}
                            now={initialNow}
                            read={isRead(article.id)}
                          />
                        ))
                      )
                    ) : null}
                  </section>
                );
              })}
            </div>
            {hasMoreArticles ? (
              <div className="load-more-wrap">
                <button className="btn load-more-btn" onClick={loadMoreArticles} disabled={isLoadingMore}>
                  {isLoadingMore ? t("Đang tải...", "Loading...") : t(`Tải thêm ${nextBatch} bài`, `Load ${nextBatch} more`)}
                </button>
                {loadMoreFailed ? (
                  <p className="load-more-error">
                    {t("Chưa tải thêm được bài viết. Hãy thử lại.", "Could not load articles. Please try again.")}
                  </p>
                ) : null}
              </div>
            ) : null}
          </>
        )}

        <div className="mobile-aside">
          <RightDiscovery xQuotes={initialData.xQuotes} now={initialNow} isAdmin={isAdmin} />
        </div>
        </main>
      </div>

      {drawerOpen ? (
        <div
          className="mobile-drawer open"
          onClick={(event) => {
            if ((event.target as HTMLElement).classList.contains("mobile-drawer")) setDrawerOpen(false);
          }}
        >
          <div className="drawer-content">
            <button className="drawer-close" onClick={() => setDrawerOpen(false)} aria-label={t("Đóng", "Close")}>
              <X size={14} />
            </button>
            <h3 style={{ fontFamily: "var(--font-sans)", fontSize: 18, margin: 0 }}>{t("Lọc feed", "Refine the feed")}</h3>
            <LeftFilters
              filters={filters}
              setFilters={setFilters}
              categories={initialData.categories}
              articles={articles}
            />
            <button
              className="btn"
              style={{ background: "var(--ink)", color: "white", borderColor: "var(--ink)", height: 40 }}
              onClick={() => setDrawerOpen(false)}
            >
              {t(`Xem ${filtered.length} bài`, `Show ${filtered.length} articles`)}
            </button>
          </div>
        </div>
      ) : null}
    </div>
    </>
  );
}
