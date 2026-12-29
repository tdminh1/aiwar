"use client";

import { Pause, Play } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type CSSProperties, useEffect, useMemo, useRef, useState } from "react";
import { useLocale } from "@/components/LocaleProvider";
import { Rocket } from "@/components/Rocket";
import { articlePath } from "@/lib/routing";
import { sourceColor, steadyNumber } from "@/lib/source-colors";
import type { Article, Source } from "@/lib/types";

const DAY_MS = 86_400_000;
const DAYS_SHOWN = 7;
const ALTITUDE_LINES = [1, 3, DAYS_SHOWN];
/** Side-by-side places over a pad, the middle one first. */
const LANES = [0, -1, 1, -2, 2, -3, 3];
/** Rockets over each other stay at least this far apart, so each can be clicked. */
const MIN_GAP = 0.16;
const MAX_STARS = 400;
/** Lets the article's own closing motion finish before its rocket leaves. */
const TAKEOFF_DELAY_MS = 450;

/** 0 on the pad, 1 a week later. The first days get more room, as most readers look there. */
const altitude = (days: number) => Math.sqrt(Math.min(Math.max(days, 0), DAYS_SHOWN) / DAYS_SHOWN);

type Launch = { article: Article; x: number; altitude: number; days: number };

/** Gives every article of the last week its place over the pad of its source. */
function placeLaunches(articles: Article[], sources: Source[], now: Date) {
  const launches = new Map<string, Launch>();
  sources.forEach((source, column) => {
    const highest = new Map<number, number>();
    articles
      .filter((article) => article.source_id === source.id && article.published_at)
      .map((article) => ({ article, days: (now.getTime() - new Date(article.published_at as string).getTime()) / DAY_MS }))
      .filter(({ days }) => days <= DAYS_SHOWN)
      .sort((a, b) => a.days - b.days)
      .forEach(({ article, days }) => {
        const room = (lane: number) => altitude(days) - (highest.get(lane) ?? -1);
        const lane = LANES.find((item) => room(item) > 0.24) ?? LANES.reduce((best, item) => (room(item) > room(best) ? item : best));
        const height = Math.max(altitude(days), (highest.get(lane) ?? -1) + MIN_GAP);
        highest.set(lane, height);
        launches.set(article.id, { article, days, altitude: height, x: ((column + 0.5 + lane * 0.13) / sources.length) * 100 });
      });
  });
  return launches;
}

const starPlace = (id: string) =>
  ({ "--star-x": `${2 + steadyNumber(id, 1) * 96}%`, "--star-y": steadyNumber(id, 2).toFixed(3), "--delay": `${(-steadyNumber(id, 3) * 5).toFixed(2)}s` }) as CSSProperties;

type LaunchSiteProps = {
  articles: Article[];
  sources: Source[];
  /** Articles that pass the filters; the others are dimmed. */
  shownIds: ReadonlySet<string>;
  initialReadIds: string[];
  isRead: (id: string) => boolean;
  chosenSources: string[];
  onChooseSource: (id: string) => void;
  now: Date;
};

/** The week's articles as rockets over the pads of their sources. Reading one turns it into a star. */
export function LaunchSite({ articles, sources, shownIds, initialReadIds, isRead, chosenSources, onChooseSource, now }: LaunchSiteProps) {
  const { t } = useLocale();
  const site = useRef<HTMLElement>(null);
  const [paused, setPaused] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  // An article opened from the feed covers it and has its own address.
  const uncovered = usePathname() === "/feed";

  const launches = useMemo(() => placeLaunches(articles, sources, now), [articles, sources, now]);
  const loadedIds = useMemo(() => new Set(articles.map((article) => article.id)), [articles]);
  const earlierReads = initialReadIds.filter((id) => !loadedIds.has(id) && isRead(id));

  // A rocket leaves only when its reader can see it, not under the open article.
  const readNow = articles.filter((article) => isRead(article.id)).map((article) => article.id).join();
  const [lit, setLit] = useState(readNow);
  useEffect(() => {
    if (!uncovered || !onScreen) return;
    const timer = window.setTimeout(() => setLit(readNow), TAKEOFF_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [readNow, uncovered, onScreen]);

  useEffect(() => {
    if (!site.current) return;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), { threshold: 0.35 });
    observer.observe(site.current);
    return () => observer.disconnect();
  }, []);

  const litIds = new Set(lit.split(",").filter(Boolean));
  const starCount = litIds.size + earlierReads.length;
  const inSky = articles.filter((article) => litIds.has(article.id) || launches.has(article.id));
  const allChosen = chosenSources.length === sources.length;

  return (
    <section
      ref={site}
      className={["launch-site", (paused || !onScreen || !uncovered) && "is-still"].filter(Boolean).join(" ")}
      style={{ "--columns": sources.length } as CSSProperties}
      aria-label={t("Bãi phóng tin AI", "AI news launch site")}
    >
      <div className="launch-copy">
        <p className="launch-title">{t("Bãi phóng tin AI", "AI news launch site")}</p>
        <p>{t("Mỗi tên lửa là một bài trong 7 ngày qua, càng cũ càng bay cao. Đọc xong, nó thành một ngôi sao của bạn.", "Each rocket is an article from the last 7 days, higher as it gets older. Read it and it becomes your star.")}</p>
      </div>
      <p className="launch-stars" role="status">
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d={STAR_SHAPE} /></svg>
        {starCount ? t(`${starCount} ngôi sao của bạn`, `You lit ${starCount} ${starCount === 1 ? "star" : "stars"}`) : t("Đọc một bài để thắp ngôi sao đầu tiên", "Read an article to light your first star")}
      </p>

      {/* The list below has the same articles for keyboards and screen readers. */}
      <div className="launch-sky" aria-hidden="true">
        {ALTITUDE_LINES.map((days) => (
          <span key={days} className="launch-line" style={{ "--altitude": altitude(days) } as CSSProperties}>
            {t(`${days} ngày`, days === 1 ? "1 day" : `${days} days`)}
          </span>
        ))}
        {earlierReads.slice(0, MAX_STARS).map((id) => (
          <span key={id} className="launch is-star is-far" style={starPlace(id)}><Star /></span>
        ))}
        {inSky.map((article) => {
          const launch = launches.get(article.id);
          const isStar = litIds.has(article.id);
          const left = isStar ? steadyNumber(article.id, 1) * 100 : (launch?.x ?? 50);
          const low = !isStar && (launch?.altitude ?? 1) < 0.6;
          return (
            <Link
              key={article.id}
              href={articlePath(article)}
              prefetch={false}
              tabIndex={-1}
              data-launch={article.id}
              className={[
                "launch",
                isStar ? "is-star" : "is-rocket",
                launch && launch.days < 1 && "is-fresh",
                !shownIds.has(article.id) && "is-dim",
                left > 70 ? "tip-left" : left < 30 ? "tip-right" : null,
                !low && "tip-below",
              ].filter(Boolean).join(" ")}
              style={{ ...starPlace(article.id), "--x": `${launch?.x ?? 50}%`, "--altitude": launch?.altitude.toFixed(3) ?? 1 } as CSSProperties}
            >
              {launch ? (
                <>
                  <i className="launch-trail" />
                  <svg className="launch-rocket" viewBox="0 0 20 44"><Rocket color={sourceColor(article.source_id)} /></svg>
                </>
              ) : null}
              <Star />
              <span className="launch-tip" lang="en">{article.title}</span>
            </Link>
          );
        })}
      </div>

      <div className="launch-pads">
        {sources.map((source) => {
          const week = [...launches.values()].filter(({ article }) => article.source_id === source.id);
          const chosen = chosenSources.includes(source.id);
          return (
            <button
              key={source.id}
              type="button"
              className={["launch-pad", !chosen && "is-off", week.some(({ days }) => days < 1) && "is-busy"].filter(Boolean).join(" ")}
              style={{ "--source": sourceColor(source.id) } as CSSProperties}
              onClick={() => onChooseSource(source.id)}
              aria-pressed={!allChosen && chosen}
              aria-label={t(`Lọc bài của ${source.name}, ${week.length} bài trong 7 ngày qua`, `Filter by ${source.name}, ${week.length} articles in the last 7 days`)}
            >
              <svg className="launch-tower" viewBox="0 0 90 40" aria-hidden="true">
                <path d="M8 40V4h7v36M8 13l7 8M15 13l-7 8M8 25l7 8M15 25l-7 8M15 9h14" />
                <path className="launch-deck" d="M22 34h46l7 6H15z" />
              </svg>
              <span className="launch-logo"><img src={source.logo_path || "/assets/aiwar-logo-mark.png"} alt="" /></span>
              <span className="launch-name">{source.name}</span>
              <span className="launch-count">{t(`${week.length} bài`, `${week.length} new`)}</span>
            </button>
          );
        })}
      </div>

      <button type="button" className="launch-pause" onClick={() => setPaused(!paused)} aria-label={paused ? t("Cho bãi phóng chuyển động", "Play the animation") : t("Dừng chuyển động", "Pause the animation")}>
        {paused ? <Play size={14} /> : <Pause size={14} />}
      </button>
    </section>
  );
}

const STAR_SHAPE = "M10 0q1.2 8.8 10 10-8.8 1.2-10 10Q8.8 11.2 0 10 8.8 8.8 10 0z";

function Star() {
  return <svg className="launch-star" viewBox="0 0 20 20"><path d={STAR_SHAPE} /></svg>;
}
