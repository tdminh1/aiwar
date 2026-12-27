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
  /** Null for a guest, who has no reading progress. */
  email: string | null;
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
      <div className="papers-shell" lang="vi">
        <header className="feed-head">
          <div className="feed-head-title">
            <h1>Paper AI nổi bật mỗi tuần</h1>
            <p>
              Mười paper mỗi tuần, tóm tắt bằng tiếng Việt, theo danh sách của{" "}
              <a href={DAIR_LIST_URL} target="_blank" rel="noopener noreferrer">
                DAIR.AI
              </a>
            </p>
          </div>
          {email === null ? null : (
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
                Chưa đọc
              </button>
            </div>
          )}
        </header>

        {weeks.length ? (
          <nav className="paper-weeks" aria-label="Tuần">
            {weeks.map((item) => (
              <button
                key={item.start}
                type="button"
                onClick={() => setOpenWeek(item.start)}
                aria-current={item === week ? "true" : undefined}
              >
                <span>{formatWeek(item.all[0])}</span>
                <small>
                  {email === null ? `${item.all.length} paper` : `Đã đọc ${item.read}/${item.all.length}`}
                </small>
                <i style={{ transform: `scaleX(${item.read / item.all.length})` }} aria-hidden="true" />
              </button>
            ))}
          </nav>
        ) : null}

        {failed ? (
          <div className="empty">
            <h3>Chưa tải được danh sách paper</h3>
            <p>Bạn tải lại trang sau ít phút nhé.</p>
          </div>
        ) : !week ? (
          <div className="empty">
            <h3>Chưa có paper nào</h3>
            <p>Paper mới sẽ xuất hiện sau lần cập nhật tới.</p>
          </div>
        ) : !shown.length ? (
          <div className="empty">
            <h3>Bạn đã đọc hết paper tuần này</h3>
            {nextUnread ? (
              <button type="button" className="btn" onClick={() => setOpenWeek(nextUnread.start)}>
                Xem tuần {formatWeek(nextUnread.all[0])}
              </button>
            ) : (
              <p>Mỗi tuần sẽ có thêm paper mới.</p>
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
            <h2>{paper.headline}</h2>
            <p className="paper-card-title" lang="en">{paper.title}</p>
            {paper.rank === 1 && paper.problem ? (
              <p className="paper-card-text">{paper.problem}</p>
            ) : null}
          </>
        ) : (
          <>
            <h2 lang="en">{paper.title}</h2>
            {paper.abstract ? <p className="paper-card-text" lang="en">{paper.abstract}</p> : null}
          </>
        )}
        <div className="article-meta">
          <span>#{paper.rank}</span>
          <span>{PAPER_TOPIC_NAMES[paperTopic(paper)]}</span>
          {read ? (
            <span className="read-mark">
              <Check size={12} strokeWidth={2.5} />
              Đã đọc
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  );
}
