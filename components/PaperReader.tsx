import { ArrowRight, ExternalLink, FileText } from "lucide-react";
import Link from "next/link";
import { PaperArt } from "@/components/PaperArt";
import { PaperSummary } from "@/components/PaperSummary";
import { ReadToggle } from "@/components/ReadToggle";
import { ReaderCloseButton } from "@/components/ReaderSheet";
import { DAIR_LIST_URL, formatPaperDate, formatWeek } from "@/lib/paper-format";
import { paperPath } from "@/lib/routing";
import type { NextPaper, Paper, PaperSummary as PaperSummaryData } from "@/lib/types";

type PaperReaderProps = {
  paper: Paper;
  savedSummary: PaperSummaryData | null;
  /** Null for a guest, who has no reading progress. */
  isRead: boolean | null;
  next: NextPaper | null;
};

export function PaperReader({ paper, savedSummary, isRead, next }: PaperReaderProps) {
  const host = new URL(paper.url).hostname.replace(/^www\./, "");

  const loginPath = `/login?next=${encodeURIComponent(paperPath(paper))}`;

  return (
    <>
      <div className="reader-bar">
        <ReaderCloseButton home="/papers" />
        <span className="reader-bar-source">{paper.arxiv_id ? "arXiv" : host}</span>
        <div className="reader-bar-links">
          {paper.pdf_url ? (
            <a className="btn" href={paper.pdf_url} target="_blank" rel="noopener noreferrer">
              PDF
              <FileText size={14} />
            </a>
          ) : null}
          <a className="btn primary-btn" href={paper.url} target="_blank" rel="noopener noreferrer">
            Original
            <ExternalLink size={14} />
          </a>
        </div>
      </div>

      <article className="detail-shell story-page paper-page" lang="vi">
        <PaperArt paper={paper} />
        <header className="story-header">
          <div className="article-meta detail-meta">
            <span>
              #{paper.rank} tuần {formatWeek(paper)}
            </span>
            {paper.published_at ? (
              <>
                <span className="dot-sep">·</span>
                <time dateTime={paper.published_at}>Đăng ngày {formatPaperDate(paper.published_at)}</time>
              </>
            ) : null}
            {isRead === null ? null : (
              <ReadToggle key={paper.id} articleId={paper.id} initialRead={isRead} kind="papers" />
            )}
          </div>
          <h1 lang="en">{paper.title}</h1>
          {paper.authors.length ? <p className="paper-authors">{paper.authors.join(", ")}</p> : null}
        </header>

        {/* Writing a new guide costs money, so only members can start one. */}
        {savedSummary || isRead !== null ? (
          <PaperSummary key={paper.id} paperId={paper.id} initial={savedSummary} />
        ) : (
          <section className="story-section">
            <h2>Đọc nhanh paper</h2>
            <div className="paper-join">
              <p>Paper này chưa có bản tóm tắt tiếng Việt. Đăng nhập để tạo bản tóm tắt.</p>
              <Link className="btn primary-btn" href={loginPath}>
                Đăng nhập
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
          Paper do DAIR.AI chọn trong{" "}
          <a href={DAIR_LIST_URL} target="_blank" rel="noopener noreferrer">
            AI Papers of the Week
          </a>
          .
        </p>

        {isRead === null && savedSummary ? (
          <aside className="paper-join">
            <p>Đăng nhập để lưu paper đã đọc và theo dõi tin mới từ OpenAI, Anthropic, Google DeepMind.</p>
            <Link className="btn primary-btn" href={loginPath}>
              Đăng nhập
            </Link>
          </aside>
        ) : null}

        {next ? (
          // Replaces this paper, so closing always leads back to the list.
          <Link className="paper-next" href={paperPath(next)} replace>
            <PaperArt paper={next} />
            <div>
              <span>Đọc tiếp: #{next.rank}</span>
              <p lang={next.headline ? undefined : "en"}>{next.headline ?? next.title}</p>
            </div>
            <ArrowRight size={20} aria-hidden="true" />
          </Link>
        ) : null}
      </article>
    </>
  );
}
