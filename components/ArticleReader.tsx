import { ExternalLink } from "lucide-react";
import { ArticleSummary } from "@/components/ArticleSummary";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { ReadToggle } from "@/components/ReadToggle";
import { ReaderCloseButton } from "@/components/ReaderSheet";
import { RelatedUpdates } from "@/components/RelatedUpdates";
import { SafeImage } from "@/components/SafeImage";
import { articleSeoSummary, type ArticlePageData } from "@/lib/articles";
import { categoryName } from "@/lib/categories";
import { formatDate, type Locale, translator } from "@/lib/i18n";
import { compactText } from "@/lib/seo";
import type { ArticleSummary as ArticleSummaryData } from "@/lib/types";

type ArticleReaderProps = {
  data: ArticlePageData;
  savedSummary: ArticleSummaryData | null;
  isRead: boolean;
  locale: Locale;
  /** True when shown over the feed, false on the standalone article page. */
  inSheet?: boolean;
};

export function ArticleReader({ data, savedSummary, isRead, locale, inSheet = false }: ArticleReaderProps) {
  const t = translator(locale);
  const { article, relatedArticles, sources, topics } = data;
  const source = sources.find((item) => item.id === article.source_id);

  return (
    <>
      <div className="reader-bar">
        <ReaderCloseButton />
        <span className="reader-bar-source">
          {source?.logo_path ? <img src={source.logo_path} alt="" /> : null}
          {source?.name || article.source_domain || t("Nguồn AI", "AI source")}
        </span>
        <div className="reader-bar-links">
          <LanguageSwitch />
          <a className="btn primary-btn" href={article.url} target="_blank" rel="noopener noreferrer">
            {t("Bài gốc", "Original")}
            <ExternalLink size={14} />
          </a>
        </div>
      </div>

      <article className="detail-shell story-page">
        <header className="story-header">
          <div className="article-meta detail-meta">
            <span>{article.source_domain || article.author || t("Nguồn AI", "AI source")}</span>
            <span className="dot-sep">·</span>
            <time dateTime={article.published_at || article.created_at}>{formatDate(article.published_at || article.created_at, locale)}</time>
            {article.category ? (
              <>
                <span className="dot-sep">·</span>
                <span className="cat-chip">{categoryName(article.category, locale)}</span>
              </>
            ) : null}
            <ReadToggle key={article.id} articleId={article.id} initialRead={isRead} />
          </div>
          <h1 lang="en">{article.title}</h1>
          <p className="story-dek" lang="en">{compactText(article.excerpt || articleSeoSummary(article), 260)}</p>
        </header>

        {article.thumbnail_url ? (
          <figure className="story-media">
            <SafeImage src={article.thumbnail_url} sizes="(max-width: 820px) 100vw, 820px" />
          </figure>
        ) : null}

        <ArticleSummary key={`${article.id}-${locale}`} articleId={article.id} initial={savedSummary} />

        <RelatedUpdates articles={relatedArticles} topics={topics} sources={sources} inSheet={inSheet} locale={locale} />
      </article>
    </>
  );
}
