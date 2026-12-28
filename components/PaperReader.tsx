import { ArrowRight, ExternalLink, FileText } from "lucide-react";
import Link from "next/link";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { PaperArt } from "@/components/PaperArt";
import { PaperSummary } from "@/components/PaperSummary";
import { ReadToggle } from "@/components/ReadToggle";
import { ReaderCloseButton } from "@/components/ReaderSheet";
import { DAIR_TOPICS } from "@/lib/dair-topics";
import { formatDate, type Locale, localePath, translator } from "@/lib/i18n";
import { DAIR_ACADEMY_URL, DAIR_LIST_URL, formatWeek } from "@/lib/paper-format";
import { paperPath, paperTopicPath } from "@/lib/routing";
import type { NextPaper, Paper, PaperSummary as PaperSummaryData } from "@/lib/types";

type PaperReaderProps = {
  paper: Paper;
  savedSummary: PaperSummaryData | null;
  /** Null for a guest, who has no reading progress. */
  isRead: boolean | null;
  next: NextPaper | null;
  locale: Locale;
};

export function PaperReader({ paper, savedSummary, isRead, next, locale }: PaperReaderProps) {
  const t = translator(locale);
  const host = new URL(paper.url).hostname.replace(/^www\./, "");

  const week = formatWeek(paper, locale);
  const topics = DAIR_TOPICS.filter(({ slug }) => paper.topics.includes(slug));

  const loginPath = `/login?next=${encodeURIComponent(paperPath(paper, locale))}`;

  return (
    <>
      <div className="reader-bar">
        <ReaderCloseButton home={localePath("/papers", locale)} />
        <span className="reader-bar-source">{paper.arxiv_id ? "arXiv" : host}</span>
        <div className="reader-bar-links">
          <LanguageSwitch />
          {paper.pdf_url ? (
            <a className="btn" href={paper.pdf_url} target="_blank" rel="noopener noreferrer">
              PDF
              <FileText size={14} />
            </a>
          ) : null}
          <a className="btn primary-btn" href={paper.url} target="_blank" rel="noopener noreferrer">
            {t("Bản gốc", "Original")}
            <ExternalLink size={14} />
          </a>
        </div>
      </div>

      <article className="detail-shell story-page paper-page" lang={locale}>
        <PaperArt paper={paper} />
        <header className="story-header">
          <div className="article-meta detail-meta">
            {week ? (
              <span>
                #{paper.rank} {t("tuần", "week of")} {week}
              </span>
            ) : null}
            {paper.published_at ? (
              <>
                {week ? <span className="dot-sep">·</span> : null}
                <time dateTime={paper.published_at}>{t("Đăng ngày", "Published")} {formatDate(paper.published_at, locale, { timeZone: "UTC" })}</time>
              </>
            ) : null}
            {isRead === null ? null : (
              <ReadToggle key={paper.id} articleId={paper.id} initialRead={isRead} kind="papers" />
            )}
          </div>
          <h1 lang="en">{paper.title}</h1>
          {paper.authors.length ? <p className="paper-authors">{paper.authors.join(", ")}</p> : null}
          {topics.length ? (
            <nav className="paper-topics" aria-label={t("Chủ đề của paper", "Topics of this paper")}>
              {topics.map((topic) => (
                <Link key={topic.slug} href={paperTopicPath(topic.slug, locale)}>
                  {topic[locale]}
                </Link>
              ))}
            </nav>
          ) : null}
        </header>

        {/* Writing a new guide costs money, so only members can start one. */}
        {savedSummary || isRead !== null ? (
          <PaperSummary key={`${paper.id}-${locale}`} paperId={paper.id} initial={savedSummary} />
        ) : (
          <section className="story-section">
            <h2>{t("Đọc nhanh paper", "Quick read")}</h2>
            <div className="paper-join">
              <p>
                {t(
                  "Paper này chưa có bản tóm tắt tiếng Việt. Đăng nhập để tạo bản tóm tắt.",
                  "This paper has no English summary yet. Sign in to create one.",
                )}
              </p>
              <Link className="btn primary-btn" href={loginPath}>
                {t("Đăng nhập", "Sign in")}
              </Link>
            </div>
          </section>
        )}

        {paper.abstract ? (
          <section className="story-section paper-abstract">
            <h2>Abstract</h2>
            <p lang="en">{paper.abstract}</p>
          </section>
        ) : null}

        <p className="paper-credit">
          {t("Paper do DAIR.AI chọn trong", "Picked by DAIR.AI in")}{" "}
          <a href={week ? DAIR_LIST_URL : DAIR_ACADEMY_URL} target="_blank" rel="noopener noreferrer">
            {week ? "AI Papers of the Week" : "DAIR.AI Academy"}
          </a>
          .
        </p>

        {isRead === null && savedSummary ? (
          <aside className="paper-join">
            <p>
              {t(
                "Đăng nhập để lưu paper đã đọc và theo dõi tin mới từ OpenAI, Anthropic, Google DeepMind.",
                "Sign in to keep track of papers you have read and follow news from OpenAI, Anthropic, and Google DeepMind.",
              )}
            </p>
            <Link className="btn primary-btn" href={loginPath}>
              {t("Đăng nhập", "Sign in")}
            </Link>
          </aside>
        ) : null}

        {next ? (
          // Replaces this paper, so closing always leads back to the list.
          <Link className="paper-next" href={paperPath(next, locale)} replace>
            <PaperArt paper={next} />
            <div>
              <span>{t("Đọc tiếp", "Next")}: #{next.rank}</span>
              <p lang={next.headline ? undefined : "en"}>{next.headline ?? next.title}</p>
            </div>
            <ArrowRight size={20} aria-hidden="true" />
          </Link>
        ) : null}
      </article>
    </>
  );
}
