import { ExternalLink, FileText } from "lucide-react";
import { PaperSummary } from "@/components/PaperSummary";
import { ReadToggle } from "@/components/ReadToggle";
import { ReaderCloseButton } from "@/components/ReaderSheet";
import { DAIR_LIST_URL, formatPaperDate, formatWeek } from "@/lib/paper-format";
import type { Paper, PaperSummary as PaperSummaryData } from "@/lib/types";

type PaperReaderProps = {
  paper: Paper;
  savedSummary: PaperSummaryData | null;
  isRead: boolean;
};

export function PaperReader({ paper, savedSummary, isRead }: PaperReaderProps) {
  const host = new URL(paper.url).hostname.replace(/^www\./, "");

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

      <article className="detail-shell story-page paper-page">
        <header className="story-header">
          <div className="article-meta detail-meta">
            <span>
              #{paper.rank} of {formatWeek(paper)}
            </span>
            {paper.published_at ? (
              <>
                <span className="dot-sep">·</span>
                <time dateTime={paper.published_at}>Published {formatPaperDate(paper.published_at)}</time>
              </>
            ) : null}
            <ReadToggle key={paper.id} articleId={paper.id} initialRead={isRead} kind="papers" />
          </div>
          <h1>{paper.title}</h1>
          {paper.authors.length ? <p className="paper-authors">{paper.authors.join(", ")}</p> : null}
        </header>

        <PaperSummary key={paper.id} paperId={paper.id} initial={savedSummary} />

        {paper.abstract ? (
          <section className="story-section paper-abstract">
            <h2>Abstract</h2>
            <p>{paper.abstract}</p>
          </section>
        ) : null}

        <p className="paper-credit">
          Selected by DAIR.AI in{" "}
          <a href={DAIR_LIST_URL} target="_blank" rel="noopener noreferrer">
            AI Papers of the Week
          </a>
          .
        </p>
      </article>
    </>
  );
}
