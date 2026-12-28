"use client";

import Link from "next/link";
import { useLocale } from "@/components/LocaleProvider";
import { PaperCard } from "@/components/PaperCard";
import { useReadChanges } from "@/components/read-state";
import type { DairTopic } from "@/lib/dair-topics";
import { paperTopicPath } from "@/lib/routing";
import type { PaperListItem } from "@/lib/types";

type TopicPapersProps = {
  topic: DairTopic;
  papers: PaperListItem[];
  page: number;
  pages: number;
  failed: boolean;
  readIds: string[];
};

/** The papers of one topic, newest first. */
export function TopicPapers({ topic, papers, page, pages, failed, readIds }: TopicPapersProps) {
  const { locale, t } = useLocale();
  const readChanges = useReadChanges();
  const read = new Set(readIds);

  return (
      <div className="papers-shell" lang={locale}>
        {failed ? (
          <div className="empty">
            <h3>{t("Chưa tải được danh sách paper", "Could not load the papers")}</h3>
            <p>{t("Bạn tải lại trang sau ít phút nhé.", "Reload the page in a few minutes.")}</p>
          </div>
        ) : !papers.length ? (
          <div className="empty">
            <h3>{t("Không có paper nào ở đây", "No papers here")}</h3>
            <Link className="btn" href={paperTopicPath(topic, locale)}>
              {t("Về trang đầu của chủ đề", "Go to the first page")}
            </Link>
          </div>
        ) : (
          <div key={`${topic}-${page}`} className="paper-grid">
            {papers.map((paper) => (
              <PaperCard key={paper.id} paper={paper} read={readChanges.get(paper.id) ?? read.has(paper.id)} locale={locale} />
            ))}
          </div>
        )}

        {pages > 1 && papers.length ? (
          <nav className="paper-pages" aria-label={t("Trang", "Pages")}>
            {page > 1 ? (
              <Link className="btn" rel="prev" href={paperTopicPath(topic, locale, page - 1)}>
                {t("Mới hơn", "Newer")}
              </Link>
            ) : null}
            <span>{t(`Trang ${page}/${pages}`, `Page ${page} of ${pages}`)}</span>
            {page < pages ? (
              <Link className="btn" rel="next" href={paperTopicPath(topic, locale, page + 1)}>
                {t("Cũ hơn", "Older")}
              </Link>
            ) : null}
          </nav>
        ) : null}
      </div>
  );
}
