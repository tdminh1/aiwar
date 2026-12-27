"use client";

import { ArrowLeft, ChevronRight, ExternalLink, Newspaper, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useLocale } from "@/components/LocaleProvider";
import { loginPathForCurrentPage } from "@/lib/auth-utils";
import { categoryName } from "@/lib/categories";
import { formatWeekRange } from "@/lib/digest-format";
import { articlePath, digestPath } from "@/lib/routing";
import type { WeeklyDigest, WeeklyDigestDetail } from "@/lib/types";

type PanelView = "list" | "detail";

function redirectExpiredSession(response: Response) {
  if (response.status !== 401) return false;
  window.location.assign(loginPathForCurrentPage());
  return true;
}

// Button + slide-in side panel: click to see the list of weekly journal
// entries, click an entry to read its full recap without leaving the feed.
// /digest and /digest/[slug] still exist as shareable full pages — this is a
// faster, in-context way to reach the same data via /api/digests[/[slug]].
export function DigestPanel() {
  const { locale, t } = useLocale();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<PanelView>("list");

  const [digests, setDigests] = useState<WeeklyDigest[] | null>(null);
  const [loadingList, setLoadingList] = useState(false);
  const [listFailed, setListFailed] = useState(false);

  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [detailCache, setDetailCache] = useState<Record<string, WeeklyDigestDetail>>({});
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailFailed, setDetailFailed] = useState(false);

  async function loadList() {
    setLoadingList(true);
    setListFailed(false);

    try {
      const response = await fetch("/api/digests");
      if (redirectExpiredSession(response)) return;
      if (!response.ok) throw new Error(`Digest list request failed with ${response.status}`);

      const payload = (await response.json()) as { digests: WeeklyDigest[] };
      setDigests(payload.digests);
    } catch {
      setListFailed(true);
    } finally {
      setLoadingList(false);
    }
  }

  function openPanel() {
    setOpen(true);
    setView("list");
    if (!digests && !loadingList) void loadList();
  }

  async function openDigest(slug: string) {
    setSelectedSlug(slug);
    setView("detail");
    if (detailCache[`${locale}:${slug}`]) return;

    setLoadingDetail(true);
    setDetailFailed(false);

    try {
      const response = await fetch(`/api/digests/${slug}?lang=${locale}`);
      if (redirectExpiredSession(response)) return;
      if (!response.ok) throw new Error(`Digest request failed with ${response.status}`);

      const payload = (await response.json()) as WeeklyDigestDetail;
      setDetailCache((cache) => ({ ...cache, [`${locale}:${slug}`]: payload }));
    } catch {
      setDetailFailed(true);
    } finally {
      setLoadingDetail(false);
    }
  }

  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      <button type="button" className="digest-panel-trigger" onClick={openPanel}>
        <Newspaper size={14} />
        {t("Bản tin tuần", "Weekly digest")}
      </button>

      {open ? (
        <div
          className="digest-panel-overlay"
          onClick={(event) => {
            if ((event.target as HTMLElement).classList.contains("digest-panel-overlay")) setOpen(false);
          }}
        >
          <div className="digest-panel" role="dialog" aria-label={t("Bản tin tuần", "Weekly digest")}>
            <div className="digest-panel-header">
              {view === "detail" ? (
                <button
                  type="button"
                  className="digest-panel-icon-btn"
                  onClick={() => setView("list")}
                  aria-label={t("Về danh sách", "Back to list")}
                >
                  <ArrowLeft size={16} />
                </button>
              ) : (
                <span className="digest-panel-title">{t("Bản tin tuần", "Weekly digest")}</span>
              )}
              <button type="button" className="digest-panel-icon-btn" onClick={() => setOpen(false)} aria-label={t("Đóng", "Close")}>
                <X size={16} />
              </button>
            </div>

            <div className="digest-panel-body">
              {view === "list" ? (
                <DigestList digests={digests} loading={loadingList} failed={listFailed} onRetry={loadList} onSelect={openDigest} />
              ) : (
                <DigestDetail
                  detail={selectedSlug ? detailCache[`${locale}:${selectedSlug}`] : undefined}
                  loading={loadingDetail}
                  failed={detailFailed}
                  onRetry={() => selectedSlug && openDigest(selectedSlug)}
                />
              )}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

function DigestList({
  digests,
  loading,
  failed,
  onRetry,
  onSelect,
}: {
  digests: WeeklyDigest[] | null;
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  onSelect: (slug: string) => void;
}) {
  const { locale, t } = useLocale();

  if (loading && !digests) {
    return <p className="digest-panel-status">{t("Đang tải…", "Loading…")}</p>;
  }

  if (failed) {
    return (
      <div className="digest-panel-status">
        <p>{t("Chưa tải được danh sách bản tin.", "Could not load the digests.")}</p>
        <button type="button" className="btn" onClick={onRetry}>
          {t("Thử lại", "Try again")}
        </button>
      </div>
    );
  }

  if (!digests || digests.length === 0) {
    return <p className="digest-panel-status">{t("Chưa có bản tin nào. Bản tin mới được đăng vào mỗi thứ Hai.", "No digests yet. A new one is published every Monday.")}</p>;
  }

  return (
    <div className="digest-panel-list">
      {digests.map((digest) => (
        <button
          key={digest.id}
          type="button"
          className="digest-panel-list-item"
          onClick={() => onSelect(digest.slug || digest.week_start)}
        >
          <span className="digest-panel-list-item-body">
            <strong>{formatWeekRange(digest.week_start, digest.week_end, locale)}</strong>
            <span>{digest.status === "failed"
                ? t("Chưa sẵn sàng", "Not ready")
                : t(`${digest.articles_considered} bài viết`, `${digest.articles_considered} articles`)}</span>
          </span>
          <ChevronRight size={16} />
        </button>
      ))}
    </div>
  );
}

function DigestDetail({
  detail,
  loading,
  failed,
  onRetry,
}: {
  detail: WeeklyDigestDetail | null | undefined;
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
}) {
  const { locale, t } = useLocale();

  if (loading && !detail) {
    return <p className="digest-panel-status">{t("Đang tải…", "Loading…")}</p>;
  }

  if (failed) {
    return (
      <div className="digest-panel-status">
        <p>{t("Chưa tải được bản tin này.", "Could not load this digest.")}</p>
        <button type="button" className="btn" onClick={onRetry}>
          {t("Thử lại", "Try again")}
        </button>
      </div>
    );
  }

  if (!detail) return null;

  const { digest, sourceStats, categories } = detail;

  return (
    <div className="digest-panel-detail">
      <h3>{formatWeekRange(digest.week_start, digest.week_end, locale)}</h3>

      {digest.status === "failed" ? (
        <p className="digest-error-dek">
          {t("Bản tin tuần này chưa sẵn sàng.", "This week's digest is not ready yet.")}
        </p>
      ) : (
        <p className="digest-panel-summary" lang={digest.text_locale ?? "vi"}>{digest.overall_summary}</p>
      )}

      {locale === "en" && digest.status === "success" && !digest.text_locale ? (
        <p className="digest-disclaimer">The English version of this digest is not ready yet.</p>
      ) : null}

      {sourceStats.length ? (
        <div className="digest-stats">
          {sourceStats.map(({ source, count }) => (
            <span key={source.id} className="src-chip digest-stat-chip">
              <span className={`source-dot ${source.id}`} />
              {source.name}
              <span className="digest-stat-count">{count}</span>
            </span>
          ))}
        </div>
      ) : null}

      {categories.map((category) => (
        <div key={category.category} className="digest-panel-category">
          <h4>{categoryName(category.category, locale)}</h4>
          <p lang={digest.text_locale ?? "vi"}>{category.summary}</p>
          <div className="digest-panel-articles">
            {category.articles.map((article) => (
              <Link key={article.id} className="digest-panel-article" href={articlePath(article)}>
                <span>{article.source_domain || article.author || t("Nguồn AI", "AI source")}</span>
                <strong lang="en">{article.title}</strong>
              </Link>
            ))}
          </div>
        </div>
      ))}

      <Link className="digest-panel-full-link" href={digestPath(digest, locale)}>
        {t("Mở trang đầy đủ", "Open full page")}
        <ExternalLink size={12} />
      </Link>
    </div>
  );
}
