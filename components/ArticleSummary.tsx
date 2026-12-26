"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { loginPathForCurrentPage } from "@/lib/auth-utils";
import type { ArticleSummary as ArticleSummaryData } from "@/lib/types";

type Status = "loading" | "ready" | "unavailable" | "error";

/** Vietnamese summary of an article, generated the first time someone opens it. */
export function ArticleSummary({ articleId, initial }: { articleId: string; initial: ArticleSummaryData | null }) {
  const [summary, setSummary] = useState(initial);
  const [status, setStatus] = useState<Status>(initial ? "ready" : "loading");
  const requested = useRef(Boolean(initial));

  const request = useCallback(async () => {
    try {
      const response = await fetch(`/api/articles/${articleId}/summary`, { method: "POST" });
      if (response.status === 401) {
        window.location.assign(loginPathForCurrentPage());
        return;
      }
      if (response.status === 422) {
        setStatus("unavailable");
        return;
      }
      if (!response.ok) throw new Error(`Summary request failed with ${response.status}`);

      const payload = (await response.json()) as { summary: ArticleSummaryData };
      setSummary(payload.summary);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, [articleId]);

  useEffect(() => {
    if (requested.current) return;
    requested.current = true;
    void request();
  }, [request]);

  return (
    <section className="story-section" lang="vi" aria-busy={status === "loading"}>
      <h2>Tóm tắt bài viết</h2>

      {status === "loading" ? (
        <div className="article-summary-loading" role="status">
          <p>Đang tóm tắt bài viết, thường mất dưới một phút…</p>
          <span />
          <span />
          <span />
        </div>
      ) : null}

      {status === "unavailable" ? <p>Chưa đọc được nội dung bài này để tóm tắt. Bạn xem bài gốc ở nút phía trên nhé.</p> : null}

      {status === "error" ? (
        <div className="article-summary-error" role="alert">
          <p>Chưa tạo được tóm tắt.</p>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setStatus("loading");
              void request();
            }}
          >
            Thử lại
          </button>
        </div>
      ) : null}

      {status === "ready" && summary ? (
        <div className="article-summary">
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
        </div>
      ) : null}
    </section>
  );
}
