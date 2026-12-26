"use client";

import { Check, ChevronDown } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { FeedTopbar } from "@/components/FeedTopbar";
import { useReadChanges } from "@/components/read-state";
import { DAIR_LIST_URL, formatWeek } from "@/lib/paper-format";
import { paperPath } from "@/lib/routing";
import type { PaperListItem } from "@/lib/types";

const AUTHORS_SHOWN = 3;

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
  const [collapsedWeeks, setCollapsedWeeks] = useState<Record<string, boolean>>({});
  // As in the feed, a paper read while "Unread" is on stays in place.
  const [readWhenFiltered, setReadWhenFiltered] = useState<ReadonlySet<string> | null>(null);
  const unreadOnly = readWhenFiltered !== null;

  const shown = papers.filter((paper) => !(readWhenFiltered?.has(paper.id) && isRead(paper.id)));
  const weeks = [...new Set(shown.map((paper) => paper.week_start))].map((start) =>
    shown.filter((paper) => paper.week_start === start),
  );
  const unreadCount = papers.filter((paper) => !isRead(paper.id)).length;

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
              {papers.length ? ` · ${unreadCount} unread` : ""}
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

        {failed ? (
          <div className="empty">
            <h3>Could not load papers</h3>
            <p>Please reload the page in a moment.</p>
          </div>
        ) : !papers.length ? (
          <div className="empty">
            <h3>No papers yet</h3>
            <p>They will appear after the next scheduled crawl.</p>
          </div>
        ) : !shown.length ? (
          <div className="empty">
            <h3>No unread papers</h3>
            <p>You have read every paper from the last weeks.</p>
          </div>
        ) : (
          <div className="feed-list">
            {weeks.map((week) => {
              const key = week[0].week_start;
              const collapsed = Boolean(collapsedWeeks[key]);

              return (
                <section key={key} className={`week-section ${collapsed ? "collapsed" : ""}`}>
                  <button
                    type="button"
                    className="week-toggle"
                    onClick={() => setCollapsedWeeks((current) => ({ ...current, [key]: !collapsed }))}
                    aria-expanded={!collapsed}
                  >
                    <span className="label">{formatWeek(week[0])}</span>
                    <span className="count">{week.length}</span>
                    <ChevronDown size={14} className="chev" />
                  </button>
                  {collapsed ? null : week.map((paper) => <PaperRow key={paper.id} paper={paper} read={isRead(paper.id)} />)}
                </section>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}

function PaperRow({ paper, read }: { paper: PaperListItem; read: boolean }) {
  const moreAuthors = paper.authors.length - AUTHORS_SHOWN;

  return (
    <Link className={`paper-row ${read ? "is-read" : ""}`} href={paperPath(paper)}>
      <span className="paper-rank">{paper.rank}</span>
      <div className="article-body">
        <h3 className="article-title">{paper.title}</h3>
        {paper.headline ? (
          <p className="article-excerpt" lang="vi">
            {paper.headline}
          </p>
        ) : paper.abstract ? (
          <p className="article-excerpt">{paper.abstract}</p>
        ) : null}
        <div className="article-meta">
          {paper.authors.length ? (
            <span>
              {paper.authors.slice(0, AUTHORS_SHOWN).join(", ")}
              {moreAuthors > 0 ? ` +${moreAuthors}` : ""}
            </span>
          ) : null}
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
