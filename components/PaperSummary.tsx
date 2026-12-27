"use client";

import { GeneratedSummary } from "@/components/GeneratedSummary";
import type { ReactNode } from "react";
import type { PaperSummary as PaperSummaryData } from "@/lib/types";

// Shares, ratios, and multiples ("86,6%", "10/12", "5,6 lần"), but not versions or names.
const FIGURE = /(\d+(?:[.,]\d+)*(?:\s?[-–]\s?\d+(?:[.,]\d+)*)?\s?(?:%|×|lần(?!\p{L}))|(?<![\d/])\d+\/\d+(?![\d/]))/gu;

/** Makes the measurements in a result easy to spot. */
const withFigures = (text: string): ReactNode[] =>
  text.split(FIGURE).map((part, index) => (index % 2 ? <strong key={index}>{part}</strong> : part));

/** Vietnamese reading guide for a paper, generated the first time someone opens it. */
export function PaperSummary({ paperId, initial }: { paperId: string; initial: PaperSummaryData | null }) {
  return (
    <GeneratedSummary
      endpoint={`/api/papers/${paperId}/summary`}
      initial={initial}
      title="Đọc nhanh paper"
      unavailable="Chưa đọc được nội dung paper này để tóm tắt. Bạn xem bản gốc ở nút phía trên nhé."
    >
      {(summary) => (
        <div className="paper-guide">
          <p className="paper-lead">{summary.headline}</p>
          <div>
            <h3>Giải quyết vấn đề gì</h3>
            <p>{summary.problem}</p>
          </div>
          <div>
            <h3>Cách làm</h3>
            <p>{summary.approach}</p>
          </div>
          {summary.results.length ? (
            <div className="paper-results">
              <h3>Kết quả chính</h3>
              <ul>
                {summary.results.map((result) => (
                  <li key={result}>{withFigures(result)}</li>
                ))}
              </ul>
            </div>
          ) : null}
          <div>
            <h3>Vì sao đáng quan tâm</h3>
            <p>{summary.significance}</p>
          </div>
          <div>
            <h3>Hạn chế</h3>
            <p>{summary.limitations}</p>
          </div>
          <p className="digest-disclaimer">
            {summary.basis === "abstract"
              ? "AI tóm tắt từ phần abstract vì chưa đọc được toàn văn. Hãy đối chiếu với paper gốc."
              : "AI tóm tắt từ paper gốc. Hãy đối chiếu với paper gốc khi cần độ chính xác."}
          </p>
        </div>
      )}
    </GeneratedSummary>
  );
}
