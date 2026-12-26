import { ExternalLink } from "lucide-react";
import { ArticleSummary } from "@/components/ArticleSummary";
import { ReadToggle } from "@/components/ReadToggle";
import { ReaderCloseButton } from "@/components/ReaderSheet";
import { RelatedUpdates } from "@/components/RelatedUpdates";
import { SafeImage } from "@/components/SafeImage";
import { articleSeoSummary, type ArticlePageData } from "@/lib/articles";
import { compactText } from "@/lib/seo";
import type { ArticleSummary as ArticleSummaryData } from "@/lib/types";

type ArticleReaderProps = {
  data: ArticlePageData;
  savedSummary: ArticleSummaryData | null;
  isRead: boolean;
  /** True when shown over the feed, false on the standalone article page. */
  inSheet?: boolean;
};

export function ArticleReader({ data, savedSummary, isRead, inSheet = false }: ArticleReaderProps) {
  const { article, relatedArticles, sources, topics } = data;
  const source = sources.find((item) => item.id === article.source_id);

  return (
    <>
      <div className="reader-bar">
        <ReaderCloseButton />
        <span className="reader-bar-source">
          {source?.logo_path ? <img src={source.logo_path} alt="" /> : null}
          {source?.name || article.source_domain || "AI source"}
        </span>
        <a className="btn primary-btn" href={article.url} target="_blank" rel="noopener noreferrer">
          Read original
          <ExternalLink size={14} />
        </a>
      </div>

      <article className="detail-shell story-page">
        <header className="story-header">
          <div className="article-meta detail-meta">
            <span>{article.source_domain || article.author || "AI source"}</span>
            <span className="dot-sep">·</span>
            <time dateTime={article.published_at || article.created_at}>{formatDate(article.published_at || article.created_at)}</time>
            {article.category ? (
              <>
                <span className="dot-sep">·</span>
                <span className="cat-chip">{article.category}</span>
              </>
            ) : null}
            <ReadToggle key={article.id} articleId={article.id} initialRead={isRead} />
          </div>
          <h1>{article.title}</h1>
          <p className="story-dek">{compactText(article.excerpt || articleSeoSummary(article), 260)}</p>
        </header>

        {article.thumbnail_url ? (
          <figure className="story-media">
            <SafeImage src={article.thumbnail_url} sizes="(max-width: 820px) 100vw, 820px" />
          </figure>
        ) : null}

        <ArticleSummary key={article.id} articleId={article.id} initial={savedSummary} />

        <RelatedUpdates articles={relatedArticles} topics={topics} sources={sources} inSheet={inSheet} />
      </article>
    </>
  );
}

function formatDate(value: string | null) {
  if (!value) return "Date unavailable";
  return new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric" }).format(new Date(value));
}
