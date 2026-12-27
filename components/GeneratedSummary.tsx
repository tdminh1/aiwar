"use client";

import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { useLocale } from "@/components/LocaleProvider";
import { loginPathForCurrentPage } from "@/lib/auth-utils";

type Status = "loading" | "ready" | "unavailable" | "error";

// The server reads the post first (a second or two), then the model writes.
const WRITING_AFTER_MS = 2_500;
const SLOW_AFTER_MS = 25_000;

function SummaryLoading() {
  const { t } = useLocale();
  const [stage, setStage] = useState<"reading" | "writing" | "slow">("reading");
  const label = {
    reading: t("Đang đọc bài gốc", "Reading the original"),
    writing: t("Đang viết tóm tắt tiếng Việt", "Writing the summary"),
    slow: t("Bài này cần thêm chút thời gian", "This one needs a little more time"),
  }[stage];

  useEffect(() => {
    const writing = setTimeout(() => setStage("writing"), WRITING_AFTER_MS);
    const slow = setTimeout(() => setStage("slow"), SLOW_AFTER_MS);
    return () => {
      clearTimeout(writing);
      clearTimeout(slow);
    };
  }, []);

  return (
    <div className="summary-loading">
      <div className="summary-loading-head">
        <span className="summary-loading-page" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
        <div>
          <p className="summary-loading-label" role="status">
            <span key={label}>{label}</span>
          </p>
          <p className="summary-loading-hint">{t(
              "Thường mất dưới một phút. Lần sau mở lại sẽ có ngay.",
              "Usually takes under a minute. Next time it opens right away.",
            )}</p>
        </div>
      </div>
      <div className="summary-loading-lines" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </div>
    </div>
  );
}

type GeneratedSummaryProps<T> = {
  /** Route that returns `{ summary }`, generating it on the first call. */
  endpoint: string;
  initial: T | null;
  title: string;
  unavailable: string;
  children: (summary: T) => ReactNode;
};

/** A summary in the reader's language that is written the first time someone opens its page. */
export function GeneratedSummary<T>({ endpoint, initial, title, unavailable, children }: GeneratedSummaryProps<T>) {
  const { locale, t } = useLocale();
  const [summary, setSummary] = useState(initial);
  const [status, setStatus] = useState<Status>(initial ? "ready" : "loading");
  const requested = useRef(Boolean(initial));

  const request = useCallback(async () => {
    try {
      const response = await fetch(`${endpoint}?lang=${locale}`, { method: "POST" });
      if (response.status === 401) {
        window.location.assign(loginPathForCurrentPage());
        return;
      }
      if (response.status === 422) {
        setStatus("unavailable");
        return;
      }
      if (!response.ok) throw new Error(`Summary request failed with ${response.status}`);

      const payload = (await response.json()) as { summary: T };
      setSummary(payload.summary);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, [endpoint, locale]);

  useEffect(() => {
    if (requested.current) return;
    requested.current = true;
    void request();
  }, [request]);

  return (
    <section className="story-section" lang={locale} aria-busy={status === "loading"}>
      <h2>{title}</h2>

      {status === "loading" ? (
        <SummaryLoading />
      ) : null}

      {status === "unavailable" ? <p>{unavailable}</p> : null}

      {status === "error" ? (
        <div className="article-summary-error" role="alert">
          <p>{t("Chưa tạo được tóm tắt.", "Could not create the summary.")}</p>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setStatus("loading");
              void request();
            }}
          >
            {t("Thử lại", "Try again")}
          </button>
        </div>
      ) : null}

      {status === "ready" && summary ? (
        <div className={initial ? "article-summary" : "article-summary is-new"}>
          {children(summary)}
        </div>
      ) : null}
    </section>
  );
}
