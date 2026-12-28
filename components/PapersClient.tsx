"use client";

import { type ReactNode, useMemo, useState } from "react";
import { FeedTopbar } from "@/components/FeedTopbar";
import { useLocale } from "@/components/LocaleProvider";
import { PaperCard } from "@/components/PaperCard";
import { useReadChanges } from "@/components/read-state";
import { DAIR_LIST_URL, formatWeek } from "@/lib/paper-format";
import type { PaperListItem } from "@/lib/types";

type PapersClientProps = {
  papers: PaperListItem[];
  failed: boolean;
  initialReadIds: string[];
  /** Null for a guest, who has no reading progress. */
  email: string | null;
  topicNav: ReactNode;
};

export function PapersClient({ papers, failed, initialReadIds, email, topicNav }: PapersClientProps) {
  const { locale, t } = useLocale();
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
      <div className="papers-shell" lang={locale}>
        <header className="feed-head">
          <div className="feed-head-title">
            <h1>{t("Paper AI nổi bật mỗi tuần", "Top AI papers of the week")}</h1>
            <p>
              {t("Mười paper mỗi tuần, tóm tắt bằng tiếng Việt, theo danh sách của", "Ten papers a week, summarized in plain English, from the list by")}{" "}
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
                {t("Chưa đọc", "Unread")}
              </button>
            </div>
          )}
        </header>
        {topicNav}

        {weeks.length ? (
          <nav className="paper-weeks" aria-label={t("Tuần", "Weeks")}>
            {weeks.map((item) => (
              <button
                key={item.start}
                type="button"
                onClick={() => setOpenWeek(item.start)}
                aria-current={item === week ? "true" : undefined}
              >
                <span>{formatWeek(item.all[0], locale)}</span>
                <small>
                  {email === null ? t(`${item.all.length} paper`, `${item.all.length} papers`) : t(`Đã đọc ${item.read}/${item.all.length}`, `${item.read}/${item.all.length} read`)}
                </small>
                <i style={{ transform: `scaleX(${item.read / item.all.length})` }} aria-hidden="true" />
              </button>
            ))}
          </nav>
        ) : null}

        {failed ? (
          <div className="empty">
            <h3>{t("Chưa tải được danh sách paper", "Could not load the papers")}</h3>
            <p>{t("Bạn tải lại trang sau ít phút nhé.", "Reload the page in a few minutes.")}</p>
          </div>
        ) : !week ? (
          <div className="empty">
            <h3>{t("Chưa có paper nào", "No papers yet")}</h3>
            <p>{t("Paper mới sẽ xuất hiện sau lần cập nhật tới.", "New papers appear after the next update.")}</p>
          </div>
        ) : !shown.length ? (
          <div className="empty">
            <h3>{t("Bạn đã đọc hết paper tuần này", "You have read all of this week's papers")}</h3>
            {nextUnread ? (
              <button type="button" className="btn" onClick={() => setOpenWeek(nextUnread.start)}>
                {t("Xem tuần", "See")} {formatWeek(nextUnread.all[0], locale)}
              </button>
            ) : (
              <p>{t("Mỗi tuần sẽ có thêm paper mới.", "New papers are added every week.")}</p>
            )}
          </div>
        ) : (
          <div key={week.start} className="paper-grid">
            {shown.map((paper) => (
              <PaperCard key={paper.id} paper={paper} read={isRead(paper.id)} lead={paper.rank === 1} locale={locale} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
