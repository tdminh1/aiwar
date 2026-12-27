"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useLocale } from "@/components/LocaleProvider";
import { SafeImage } from "@/components/SafeImage";
import type { Article, Source } from "@/lib/types";

// Shared with the feed rows, so a chip reuses the file its row already loaded.
export const ROW_IMAGE_SIZES = "(max-width: 760px) 100vw, 160px";

const MAX_CHIPS = 5;
const MAX_CHIPS_PHONE = 3;
// Beyond this many at once the reader is scrolling fast, so skip the flights.
const MAX_FLIGHTS = 3;
const FLIGHT_MS = 460;
// Space the sticky week heading takes below the top bar.
const WEEK_HEADING = 52;

type Trail = { passed: string[]; max: number };
type PendingFlight = { chips: Map<string, DOMRect>; origins: Map<string, DOMRect> };

type FeedTrailProps = {
  articles: Article[];
  sources: Source[];
  /** Changes whenever the feed is laid out differently, e.g. list to grid. */
  layoutKey: string;
};

const feedRows = () => document.querySelectorAll<HTMLElement>("[data-feed-article]");

/** The part of an article that jumps: its picture, or the source logo when it has none. */
function flyingPart(row: HTMLElement) {
  return row.querySelector<HTMLElement>(".article-thumb, .featured-thumb, .article-card-img, .src-mark") ?? row;
}

function headerLine() {
  const bar = document.querySelector(".feed-topbar");
  return (bar?.getBoundingClientRect().bottom ?? 0) + WEEK_HEADING;
}

/** Uses layout offsets, which a running animation does not affect. */
function hasPassed(row: HTMLElement, line: number) {
  const part = flyingPart(row);
  const offset = part === row ? 0 : part.offsetParent === row ? part.offsetTop : part.offsetTop - row.offsetTop;
  return row.getBoundingClientRect().top + offset + part.offsetHeight * 0.6 < line;
}

function transformBetween(from: DOMRect, to: DOMRect) {
  const x = from.left + from.width / 2 - (to.left + to.width / 2);
  const y = from.top + from.height / 2 - (to.top + to.height / 2);
  const scale = Math.min(from.width, from.height) / Math.min(to.width, to.height);
  return `translate(${x}px, ${y}px) scale(${scale})`;
}

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Articles scrolled past jump, one by one, into the left of the fixed header.
 * Scrolling back up sends them back; clicking one returns to it.
 */
export function FeedTrail({ articles, sources, layoutKey }: FeedTrailProps) {
  const { t } = useLocale();
  const [trail, setTrail] = useState<Trail>({ passed: [], max: MAX_CHIPS });
  const navRef = useRef<HTMLElement>(null);
  const passedRef = useRef<string[]>([]);
  const pendingRef = useRef<PendingFlight | null>(null);
  const byId = useMemo(() => new Map(articles.map((article) => [article.id, article])), [articles]);

  const update = useCallback((animate: boolean) => {
    const line = headerLine();
    const max = window.innerWidth <= 720 ? MAX_CHIPS_PHONE : MAX_CHIPS;
    const rows = [...feedRows()];
    // Rows are in reading order, so everything after the first unpassed row is unpassed too.
    const firstAhead = rows.findIndex((row) => !hasPassed(row, line));
    const passedRows = firstAhead === -1 ? rows : rows.slice(0, firstAhead);
    const passed = passedRows.map((row) => row.dataset.feedArticle ?? "");

    const before = new Set(passedRef.current);
    const now = new Set(passed);
    const added = passedRows.filter((row) => !before.has(row.dataset.feedArticle ?? ""));
    const returned = rows.filter((row) => {
      const id = row.dataset.feedArticle ?? "";
      return before.has(id) && !now.has(id);
    });

    if (added.length || returned.length) {
      const chips = new Map<string, DOMRect>();
      navRef.current?.querySelectorAll<HTMLElement>("[data-trail-article]").forEach((chip) => {
        chips.set(chip.dataset.trailArticle ?? "", chip.getBoundingClientRect());
      });
      const fly = animate && added.length + returned.length <= MAX_FLIGHTS && !prefersReducedMotion();
      const origins = new Map<string, DOMRect>();
      if (fly) added.forEach((row) => origins.set(row.dataset.feedArticle ?? "", flyingPart(row).getBoundingClientRect()));
      pendingRef.current = fly ? { chips, origins } : null;

      returned.forEach((row) => {
        const part = flyingPart(row);
        const chip = chips.get(row.dataset.feedArticle ?? "");
        if (fly && chip) {
          part.animate([{ transform: transformBetween(chip, part.getBoundingClientRect()) }, { transform: "none" }], {
            duration: FLIGHT_MS,
            easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
          });
        }
      });
    }

    // Set on every run: React may have re-created rows after a filter or view change.
    rows.forEach((row) => row.toggleAttribute("data-passed", now.has(row.dataset.feedArticle ?? "")));
    passedRef.current = passed;
    setTrail((current) =>
      current.max === max && current.passed.length === passed.length && current.passed.every((id, i) => id === passed[i])
        ? current
        : { passed, max },
    );
  }, []);

  useEffect(() => {
    let frame = 0;
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => update(true));
    };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [update]);

  // The list itself changed (filters, more articles, view): recount without flights.
  useEffect(() => {
    const frame = requestAnimationFrame(() => update(false));
    return () => cancelAnimationFrame(frame);
  }, [articles, layoutKey, update]);

  useLayoutEffect(() => {
    const pending = pendingRef.current;
    pendingRef.current = null;
    if (!pending) return;

    navRef.current?.querySelectorAll<HTMLElement>("[data-trail-article]").forEach((chip) => {
      const id = chip.dataset.trailArticle ?? "";
      const rect = chip.getBoundingClientRect();
      const origin = pending.origins.get(id);
      const previous = pending.chips.get(id);

      if (origin) {
        chip.animate(
          [
            { transform: transformBetween(origin, rect), easing: "cubic-bezier(0.3, 0.7, 0.3, 1)" },
            { transform: "translateY(-5px) scale(1.14)", offset: 0.72, easing: "ease-in-out" },
            { transform: "none" },
          ],
          { duration: FLIGHT_MS },
        );
      } else if (previous && Math.abs(previous.left - rect.left) > 1) {
        chip.animate([{ transform: `translateX(${previous.left - rect.left}px)` }, { transform: "none" }], {
          duration: 260,
          easing: "ease-out",
        });
      }
    });
  }, [trail]);

  function scrollToArticle(id: string) {
    const row = [...feedRows()].find((item) => item.dataset.feedArticle === id);
    if (!row) return;
    scrollPage(window.scrollY + row.getBoundingClientRect().top - headerLine() - 8);
  }

  function scrollPage(top: number) {
    window.scrollTo({ top, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }

  const visible = trail.passed.slice(-trail.max).flatMap((id) => byId.get(id) ?? []);
  const hidden = trail.passed.length - visible.length;

  return (
    <nav ref={navRef} className="feed-trail" aria-label={t("Bài viết đã lướt qua", "Articles you scrolled past")}>
      {hidden > 0 ? (
        <button
          type="button"
          className="feed-trail-more"
          onClick={() => scrollPage(0)}
          aria-label={t(`${hidden} bài trước đó. Về đầu trang`, `${hidden} earlier articles. Back to top`)}
        >
          +{hidden}
        </button>
      ) : null}
      {visible.map((article) => (
        <button
          key={article.id}
          type="button"
          className="feed-trail-item"
          onClick={() => scrollToArticle(article.id)}
          aria-label={t(`Quay lại bài ${article.title}`, `Back to ${article.title}`)}
        >
          <span className="feed-trail-chip" data-trail-article={article.id}>
            {article.thumbnail_url ? (
              <SafeImage src={article.thumbnail_url} sizes={ROW_IMAGE_SIZES} />
            ) : (
              <img
                className="feed-trail-logo"
                src={sources.find((source) => source.id === article.source_id)?.logo_path || "/assets/aiwar-logo-mark.png"}
                alt=""
              />
            )}
          </span>
          <span className="feed-trail-tip" aria-hidden="true">
            {article.title}
          </span>
        </button>
      ))}
    </nav>
  );
}
