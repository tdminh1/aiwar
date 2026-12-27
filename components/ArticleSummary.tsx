"use client";

import { GeneratedSummary } from "@/components/GeneratedSummary";
import { useLocale } from "@/components/LocaleProvider";
import type { ArticleSummary as ArticleSummaryData } from "@/lib/types";

/** Summary of an article, generated the first time someone opens it. */
export function ArticleSummary({ articleId, initial }: { articleId: string; initial: ArticleSummaryData | null }) {
  const { t } = useLocale();

  return (
    <GeneratedSummary
      endpoint={`/api/articles/${articleId}/summary`}
      initial={initial}
      title={t("Tóm tắt bài viết", "Summary")}
      unavailable={t(
        "Chưa đọc được nội dung bài này để tóm tắt. Bạn xem bài gốc ở nút phía trên nhé.",
        "This article could not be read, so there is no summary. Use the button above to open the original.",
      )}
    >
      {(summary) => (
        <>
          <p>{summary.summary}</p>
          {summary.key_points.length ? (
            <>
              <h3>{t("Điểm chính", "Key points")}</h3>
              <ul className="story-list">
                {summary.key_points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </>
          ) : null}
          <p className="digest-disclaimer">
            {summary.basis === "excerpt"
              ? t(
                  "AI tóm tắt từ phần giới thiệu ngắn vì chưa đọc được toàn bài. Hãy đối chiếu với bài gốc.",
                  "Summarized by AI from the short introduction, because the full article could not be read. Check the original.",
                )
              : t(
                  "AI tóm tắt từ bài gốc. Hãy đối chiếu với bài gốc khi cần độ chính xác.",
                  "Summarized by AI from the original article. Check the original when accuracy matters.",
                )}
          </p>
        </>
      )}
    </GeneratedSummary>
  );
}
