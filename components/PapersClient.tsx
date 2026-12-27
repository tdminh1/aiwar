"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { FeedTopbar } from "@/components/FeedTopbar";
import { PaperArt } from "@/components/PaperArt";
import { useReadChanges } from "@/components/read-state";
import { DAIR_LIST_URL, formatWeek } from "@/lib/paper-format";
import { PAPER_TOPIC_NAMES, paperTopic } from "@/lib/paper-topic";
import { paperPath } from "@/lib/routing";
import type { PaperListItem } from "@/lib/types";

type PapersClientProps = {
  papers: PaperListItem[];
  failed: boolean;
  initialReadIds: string[];
  email: string;
};

export function PapersClient({ papers, failed, initialReadIds, email }: PapersClientProps) {
  const readChanges = useReadChanges();
  const initiallyRead = useMemo(() => new Set(initialReadIds), [initialReadIds]);
  const isRead = (id: string) => readChanges.get(id) ?? initiallyRead.has(id);
  // As in the feed, a paper read while "Unread" is on stays in place.
  const [readWhenFiltered, setReadWhenFiltered] = useState<ReadonlySet<string> | null>(null);
  const unreadOnly = readWhenFiltered !== null;

  const weeks = [...new Set(papers.map((paper) => paper.week_start))].map((start) => {
    const all = papers.filter((paper) => paper.week_start === start);
    return { start, all, read: all.filter((paper) => isRead(paper.id)).length };
  });
  const [openWeek, setOpenWeek] = useState(weeks[0]?.start);
  const week = weeks.find((item) => item.start === openWeek) ?? weeks[0];
  const shown = week?.all.filter((paper) => !(readWhenFiltered?.has(paper.id) && isRead(paper.id))) ?? [];
  const nextUnread = weeks.find((item) => item.read < item.all.length);

  return (
    <>
      <FeedTopbar email={email} />
      <div className="papers-shell">
        <header className="feed-head">
          <div className="feed-head-title">
            <h1>AI papers</h1>
            <p>
              Ten top papers each week, picked by{" "}
              <a href={DAIR_LIST_URL} target="_blank" rel="noopener noreferrer">
                DAIR.AI
              </a>
            </p>
          </div>
          <div className="feed-tools">
            <button
              type="button"
              className={`unread-toggle ${unreadOnly ? "active" : ""}`}
              onClick={() =>
                setReadWhenFiltered(
                  unreadOnly ? null : new Set(papers.filter((paper) => isRead(paper.id)).map((paper) => paper.id)),
                )
              }
              aria-pressed={unreadOnly}
            >
              Unread
            </button>
          </div>
        </header>

        {weeks.length ? (
          <nav className="paper-weeks" aria-label="Weeks">
            {weeks.map((item) => (
              <button
                key={item.start}
                type="button"
                onClick={() => setOpenWeek(item.start)}
                aria-current={item === week ? "true" : undefined}
              >
                <span>{formatWeek(item.all[0])}</span>
                <small>
                  {item.read}/{item.all.length} read
                </small>
                <i style={{ transform: `scaleX(${item.read / item.all.length})` }} aria-hidden="true" />
              </button>
            ))}
          </nav>
        ) : null}

        {failed ? (
          <div className="empty">
            <h3>Could not load papers</h3>
            <p>Please reload the page in a moment.</p>
          </div>
        ) : !week ? (
          <div className="empty">
            <h3>No papers yet</h3>
            <p>They will appear after the next scheduled crawl.</p>
          </div>
        ) : !shown.length ? (
          <div className="empty">
            <h3>You have read all papers of this week</h3>
            {nextUnread ? (
              <button type="button" className="btn" onClick={() => setOpenWeek(nextUnread.start)}>
                Go to {formatWeek(nextUnread.all[0])}
              </button>
            ) : (
              <p>New papers arrive every week.</p>
            )}
          </div>
        ) : (
          <div key={week.start} className="paper-grid">
            {shown.map((paper) => (
              <PaperCard key={paper.id} paper={paper} read={isRead(paper.id)} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}

function PaperCard({ paper, read }: { paper: PaperListItem; read: boolean }) {
  return (
    <Link className={`paper-card ${paper.rank === 1 ? "is-lead" : ""} ${read ? "is-read" : ""}`} href={paperPath(paper)}>
      <PaperArt paper={paper} />
      <div className="paper-card-body">
        {paper.headline ? (
          <>
            <h2 lang="vi">{paper.headline}</h2>
            <p className="paper-card-title">{paper.title}</p>
            {paper.rank === 1 && paper.problem ? (
              <p className="paper-card-text" lang="vi">
                {paper.problem}
              </p>
            ) : null}
          </>
        ) : (
          <>
            <h2>{paper.title}</h2>
            {paper.abstract ? <p className="paper-card-text">{paper.abstract}</p> : null}
          </>
        )}
        <div className="article-meta">
          <span>#{paper.rank}</span>
          <span>{PAPER_TOPIC_NAMES[paperTopic(paper)]}</span>
          {read ? (
            <span className="read-mark">
              <Check size={12} strokeWidth={2.5} />
              Read
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  );
}
