"use client";

import { GeneratedSummary } from "@/components/GeneratedSummary";
import { useLocale } from "@/components/LocaleProvider";
import type { ReactNode } from "react";
import type { PaperSummary as PaperSummaryData } from "@/lib/types";

// Shares, ratios, and multiples ("86,6%", "10/12", "5,6 lần", "5.6 times"), but not versions or names.
const FIGURE = /(\d+(?:[.,]\d+)*(?:\s?[-–]\s?\d+(?:[.,]\d+)*)?\s?(?:%|×|(?:lần|times)(?!\p{L}))|(?<![\d/])\d+\/\d+(?![\d/]))/gu;

/** Makes the measurements in a result easy to spot. */
const withFigures = (text: string): ReactNode[] =>
  text.split(FIGURE).map((part, index) => (index % 2 ? <strong key={index}>{part}</strong> : part));

/** Reading guide for a paper, generated the first time someone opens it. */
export function PaperSummary({ paperId, initial }: { paperId: string; initial: PaperSummaryData | null }) {
  const { t } = useLocale();

  return (
    <GeneratedSummary
      endpoint={`/api/papers/${paperId}/summary`}
      initial={initial}
      title={t("Đọc nhanh paper", "Quick read")}
      unavailable={t(
        "Chưa đọc được nội dung paper này để tóm tắt. Bạn xem bản gốc ở nút phía trên nhé.",
        "This paper could not be read, so there is no summary. Use the button above to open the original.",
      )}
    >
      {(summary) => (
        <div className="paper-guide">
          <p className="paper-lead">{summary.headline}</p>
          <div>
            <h3>{t("Giải quyết vấn đề gì", "The problem")}</h3>
            <p>{summary.problem}</p>
          </div>
          <div>
            <h3>{t("Cách làm", "The approach")}</h3>
            <p>{summary.approach}</p>
          </div>
          {summary.results.length ? (
            <div className="paper-results">
              <h3>{t("Kết quả chính", "Main results")}</h3>
              <ul>
                {summary.results.map((result) => (
                  <li key={result}>{withFigures(result)}</li>
                ))}
              </ul>
            </div>
          ) : null}
          <div>
            <h3>{t("Vì sao đáng quan tâm", "Why it matters")}</h3>
            <p>{summary.significance}</p>
          </div>
          <div>
            <h3>{t("Hạn chế", "Limitations")}</h3>
            <p>{summary.limitations}</p>
          </div>
          <p className="digest-disclaimer">
            {summary.basis === "abstract"
              ? t(
                  "AI tóm tắt từ phần abstract vì chưa đọc được toàn văn. Hãy đối chiếu với paper gốc.",
                  "Summarized by AI from the abstract, because the full paper could not be read. Check the original.",
                )
              : t(
                  "AI tóm tắt từ paper gốc. Hãy đối chiếu với paper gốc khi cần độ chính xác.",
                  "Summarized by AI from the original paper. Check the original when accuracy matters.",
                )}
          </p>
        </div>
      )}
    </GeneratedSummary>
  );
}
