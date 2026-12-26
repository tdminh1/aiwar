"use client";

import { GeneratedSummary } from "@/components/GeneratedSummary";
import type { ArticleSummary as ArticleSummaryData } from "@/lib/types";

/** Vietnamese summary of an article, generated the first time someone opens it. */
export function ArticleSummary({ articleId, initial }: { articleId: string; initial: ArticleSummaryData | null }) {
  return (
    <GeneratedSummary
      endpoint={`/api/articles/${articleId}/summary`}
      initial={initial}
      title="Tóm tắt bài viết"
      unavailable="Chưa đọc được nội dung bài này để tóm tắt. Bạn xem bài gốc ở nút phía trên nhé."
    >
      {(summary) => (
        <>
          <p>{summary.summary}</p>
          {summary.key_points.length ? (
            <>
              <h3>Điểm chính</h3>
              <ul className="story-list">
                {summary.key_points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </>
          ) : null}
          <p className="digest-disclaimer">
            {summary.basis === "excerpt"
              ? "AI tóm tắt từ phần giới thiệu ngắn vì chưa đọc được toàn bài. Hãy đối chiếu với bài gốc."
              : "AI tóm tắt từ bài gốc. Hãy đối chiếu với bài gốc khi cần độ chính xác."}
          </p>
        </>
      )}
    </GeneratedSummary>
  );
}
