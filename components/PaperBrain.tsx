"use client";

import { ArrowLeft, Pause, Play } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type MouseEvent, type PointerEvent, useEffect, useMemo, useRef, useState } from "react";
import { type Brain, type FreshPaper, startBrain } from "@/components/brain-motion";
import { useLocale } from "@/components/LocaleProvider";
import { BRAIN_HEIGHT, BRAIN_MAP, BRAIN_WIDTH } from "@/lib/brain-map";
import { BRAIN_REGIONS } from "@/lib/brain-regions";
import { DAIR_TOPICS, type DairTopic, topicName } from "@/lib/dair-topics";
import { localePath } from "@/lib/i18n";
import { DAIR_ACADEMY_URL } from "@/lib/paper-format";
import { paperTopicPath } from "@/lib/routing";

type PaperBrainProps = {
  /** The topic whose papers are listed below; null for the weekly lists. */
  current: DairTopic | null;
  counts: Record<string, number>;
  fresh: FreshPaper[];
  freshDays: number;
};

const LATEST_SHOWN = 3;

/** The topics as regions of a brain, with a dot for every paper. Choosing a region lists its papers. */
export function PaperBrain({ current, counts, fresh, freshDays }: PaperBrainProps) {
  const { locale, t } = useLocale();
  const router = useRouter();
  const svg = useRef<SVGSVGElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pills = useRef<HTMLElement>(null);
  const [brain, setBrain] = useState<Brain | null>(null);
  const [hovered, setHovered] = useState<DairTopic | null>(null);
  const [dot, setDot] = useState<ReturnType<Brain["point"]>>(null);
  const [paused, setPaused] = useState(false);
  // Shows the choice at once, while its papers are still loading.
  const [going, setGoing] = useState<{ from: DairTopic | null; to: DairTopic | null } | null>(null);
  const chosen = going && going.from === current ? going.to : current;
  const active = hovered ?? chosen;
  const hasPapers = Object.keys(counts).length > 0;

  const number = (value: number) => value.toLocaleString(locale === "vi" ? "vi-VN" : "en-US");
  const countMap = useMemo(() => new Map(Object.entries(counts)), [counts]);
  const papersOf = (slug: DairTopic) => fresh.filter((paper) => paper.topics.includes(slug));

  // The server sends new objects with every page, so compare what is in them.
  const drawn = JSON.stringify([counts, fresh.map((paper) => paper.id)]);
  useEffect(() => {
    if (!svg.current || !canvas.current) return;
    const started = startBrain({
      svg: svg.current,
      canvas: canvas.current,
      counts: countMap,
      fresh,
      labelLines: (slug) => BRAIN_REGIONS[slug].label[locale],
    });
    setBrain(started);
    return () => started?.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `drawn` stands for countMap and fresh
  }, [drawn, locale]);

  useEffect(() => brain?.setActive(active), [brain, active]);

  // Moves only while it is on screen, and never for readers who prefer less motion.
  useEffect(() => {
    if (!brain || !canvas.current) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    const update = () => brain.setMoving(visible && !paused && !calm.matches);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    observer.observe(canvas.current);
    calm.addEventListener("change", update);
    update();
    return () => {
      observer.disconnect();
      calm.removeEventListener("change", update);
    };
  }, [brain, paused]);

  // On a narrow screen the chosen topic can be outside the visible part of the row.
  useEffect(() => {
    const row = pills.current;
    const pill = row?.querySelector<HTMLElement>("[aria-current]");
    if (row && pill) row.scrollLeft = pill.offsetLeft - row.offsetLeft - (row.clientWidth - pill.offsetWidth) / 2;
  }, [chosen]);

  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    setDot(brain?.point(event.clientX, event.clientY) ?? null);
  };

  const openRegion = (event: MouseEvent, slug: DairTopic) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (dot) return router.push(dot.paper.href, { scroll: false });
    if (slug === chosen) return;
    setGoing({ from: current, to: slug });
    router.push(paperTopicPath(slug, locale), { scroll: false });
  };

  const shown = active && { ...BRAIN_REGIONS[active], slug: active, name: topicName(active, locale), latest: papersOf(active) };

  return (
    <div className="brain-wrap">
      <section className={["brain", chosen && "is-small", active && "has-active"].filter(Boolean).join(" ")}>
        <div className="brain-copy">
          {chosen ? (
            <Link className="brain-back" href={localePath("/papers", locale)} scroll={false} onNavigate={() => setGoing({ from: current, to: null })}>
              <ArrowLeft size={15} /> {t("Cả bộ não", "The whole brain")}
            </Link>
          ) : null}
          <h1>{chosen ? t(`Paper AI: ${topicName(chosen, locale)}`, `AI papers: ${topicName(chosen, locale)}`) : t("Bộ não của những paper AI", "The brain of AI papers")}</h1>
          {shown ? (
            <div key={shown.slug} className="brain-note">
              {shown.slug === chosen ? null : <h2>{shown.name}</h2>}
              <p>
                <b>{t(`${number(counts[shown.slug] ?? 0)} paper`, `${number(counts[shown.slug] ?? 0)} papers`)}</b>
                {shown.latest.length ? t(`, ${shown.latest.length} mới trong ${freshDays} ngày qua`, `, ${shown.latest.length} new in the last ${freshDays} days`) : null}.{" "}
                {shown.why[locale]}
              </p>
              {!chosen && shown.latest.length ? (
                <ul>
                  {shown.latest.slice(0, LATEST_SHOWN).map((paper) => (
                    <li key={paper.id}>{paper.title}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : (
            <div className="brain-note">
              <p>{t("Mười chủ đề là mười vùng não. Chọn một vùng để đọc paper trong đó.", "Ten topics, ten regions. Pick one to read its papers.")}</p>
              {hasPapers ? (
                <ul className="brain-key">
                  <li><i /> {t("Mỗi chấm là một paper. Paper có nhiều chủ đề nằm ở nhiều vùng.", "Each dot is a paper. A paper with several topics is in several regions.")}</li>
                  {fresh.length ? <li><i className="is-fresh" /> <span>{t(`Paper mới trong ${freshDays} ngày qua. `, `New in the last ${freshDays} days. `)}<span className="brain-hint">{t("Bấm vào chấm để mở.", "Click a dot to open it.")}</span></span></li> : null}
                </ul>
              ) : null}
            </div>
          )}
          <p className="brain-credit">
            {t("Tuyển chọn và phân loại bởi", "Picked and sorted by")}{" "}
            <a href={DAIR_ACADEMY_URL} target="_blank" rel="noopener noreferrer">DAIR.AI Academy</a>
          </p>
        </div>

        {hasPapers ? (
          <div
            className={dot ? "brain-map is-on-dot" : "brain-map"}
            onPointerMove={onPointerMove}
            onPointerLeave={() => {
              brain?.leave();
              setDot(null);
              setHovered(null);
            }}
          >
            {/* The links below the brain do the same for keyboards and screen readers. */}
            <svg ref={svg} viewBox={`0 0 ${BRAIN_WIDTH} ${BRAIN_HEIGHT}`} aria-hidden="true">
              {DAIR_TOPICS.map(({ slug }, i) => {
                const { color, ink, label, at, size } = BRAIN_REGIONS[slug];
                return (
                  <g key={slug} data-region={slug} className={slug === active ? "is-active" : undefined}>
                    <a
                      href={paperTopicPath(slug, locale)}
                      tabIndex={-1}
                      className="brain-region"
                      style={{ "--from-x": `${(at[0] - 520) * 0.5}px`, "--from-y": `${(at[1] - 330) * 0.5}px`, animationDelay: `${i * 45}ms` } as React.CSSProperties}
                      onPointerEnter={(event) => event.pointerType === "mouse" && setHovered(slug)}
                      onPointerLeave={() => setHovered(null)}
                      onClick={(event) => openRegion(event, slug)}
                    >
                      <path d={BRAIN_MAP[slug].shape} fill={color} />
                      <path d={BRAIN_MAP[slug].folds} className="brain-folds" fill={ink === "#1e1f1f" ? "#1e1f1f" : "#000"} />
                      <path className="brain-dots" stroke={ink} />
                      <text x={at[0]} y={at[1]} fill={ink} stroke={color} style={{ "--size": `${size}px` } as React.CSSProperties} className={size < 20 ? "is-long" : undefined}>
                        {label[locale].map((line, n) => <tspan key={line} x={at[0]} dy={n ? size * 1.05 : 0}>{line}</tspan>)}
                        <tspan className="brain-count" x={at[0]} dy={21}>{number(counts[slug] ?? 0)}</tspan>
                      </text>
                    </a>
                  </g>
                );
              })}
            </svg>
            <canvas ref={canvas} aria-hidden="true" />
            {dot ? (
              <div className="brain-tip" style={{ left: `${dot.left}%`, top: `${dot.top}%`, transform: `translate(${dot.left > 60 ? "-100%" : dot.left < 25 ? "0" : "-50%"}, ${dot.top < 25 ? "18px" : "calc(-100% - 14px)"})` }}>
                {dot.paper.title}
              </div>
            ) : null}
            <button type="button" className="brain-pause" onClick={() => setPaused(!paused)} aria-label={paused ? t("Cho bộ não chuyển động", "Play the animation") : t("Dừng chuyển động", "Pause the animation")}>
              {paused ? <Play size={15} /> : <Pause size={15} />}
            </button>
          </div>
        ) : null}
      </section>

      {hasPapers || chosen ? (
        <nav ref={pills} className="paper-topics" aria-label={t("Chủ đề paper", "Paper topics")}>
          <Link href={localePath("/papers", locale)} aria-current={chosen ? undefined : "page"} scroll={false} onNavigate={() => setGoing({ from: current, to: null })}>
            {t("Theo tuần", "By week")}
          </Link>
          {DAIR_TOPICS.map(({ slug }) => (
            <Link
              key={slug}
              href={paperTopicPath(slug, locale)}
              aria-current={slug === chosen ? "page" : undefined}
              scroll={false}
              onNavigate={() => setGoing({ from: current, to: slug })}
              onPointerEnter={(event) => event.pointerType === "mouse" && setHovered(slug)}
              onPointerLeave={() => setHovered(null)}
              onFocus={() => setHovered(slug)}
              onBlur={() => setHovered(null)}
            >
              <i style={{ background: BRAIN_REGIONS[slug].color }} />
              {topicName(slug, locale)}
              {counts[slug] ? <small>{number(counts[slug])}</small> : null}
            </Link>
          ))}
        </nav>
      ) : null}
    </div>
  );
}
