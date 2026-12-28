"use client";

import { ArrowUpRight } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { IndustryBuilding } from "@/components/IndustryBuilding";
import { useLocale } from "@/components/LocaleProvider";
import type { Locale } from "@/lib/i18n";
import { CASE_SOURCES, countPurposes, type IndustryCase, isPurpose, type Purpose, PURPOSES, type Reporter, type ResultBasis } from "@/lib/industries";

export const RESULT_NAMES: Record<ResultBasis, Record<Locale, string>> = {
  measured: { vi: "Kết quả", en: "Result" },
  pilot: { vi: "Kết quả thử nghiệm", en: "Pilot result" },
  estimate: { vi: "Kết quả ước tính", en: "Estimated result" },
  projection: { vi: "Kết quả dự kiến", en: "Expected result" },
  none: { vi: "Kết quả", en: "Result" },
};

const REPORTER_NOTES: Record<Reporter, Record<Locale, string> | null> = {
  company: { vi: "Số liệu do doanh nghiệp công bố", en: "Reported by the company" },
  vendor: { vi: "Số liệu do nhà cung cấp công nghệ công bố", en: "Reported by the technology vendor" },
  independent: { vi: "Số liệu do bên độc lập kiểm chứng", en: "Checked by an independent party" },
  unclear: null,
};

function Case({ item }: { item: IndustryCase }) {
  const { locale, t } = useLocale();
  const note = REPORTER_NOTES[item.reportedBy];
  return (
    <article className="case" id={`case-${item.id}`}>
      <header>
        <p>
          <strong>{item.company}</strong>
          <span>{PURPOSES[item.purpose][locale]}</span>
        </p>
        <h2>{item.title}</h2>
      </header>
      <dl>
        {item.problem ? (
          <div>
            <dt>{t("Vấn đề", "Problem")}</dt>
            <dd>{item.problem}</dd>
          </div>
        ) : null}
        <div>
          <dt>{t("Cách dùng AI", "How AI is used")}</dt>
          <dd>{item.solution}</dd>
        </div>
        {item.result ? (
          <div className="case-result">
            <dt>{RESULT_NAMES[item.resultBasis][locale]}</dt>
            <dd>{item.result}</dd>
            {note ? <dd className="case-note">{note[locale]}</dd> : null}
          </div>
        ) : null}
      </dl>
      <a href={item.url} target="_blank" rel="noopener noreferrer" aria-label={`${t("Đọc bài gốc về", "Read the original about")} ${item.company}, ${CASE_SOURCES[item.source].name}`}>
        {t("Đọc bài gốc tại", "Read the original at")} {CASE_SOURCES[item.source].name} <ArrowUpRight size={15} />
      </a>
    </article>
  );
}

type PurposeFilterProps = {
  cases: { purpose: Purpose }[];
  purpose: Purpose | null;
  onChange: (purpose: Purpose | null) => void;
};

/** Buttons for what the AI is used for, each with its number of cases. */
export function PurposeFilter({ cases, purpose, onChange }: PurposeFilterProps) {
  const { locale, t } = useLocale();
  const purposes = countPurposes(cases);
  if (purposes.length < 2) return null;

  return (
    <div className="case-filters" role="group" aria-label={t("Lọc theo việc AI làm", "Filter by what the AI does")}>
      <button type="button" aria-pressed={!purpose} onClick={() => onChange(null)}>
        {t("Tất cả", "All")} <span>{cases.length}</span>
      </button>
      {purposes.map(({ id, count }) => (
        <button key={id} type="button" aria-pressed={purpose === id} onClick={() => onChange(id)}>
          {PURPOSES[id][locale]} <span>{count}</span>
        </button>
      ))}
    </div>
  );
}

type CaseListProps = {
  slug: string;
  cases: IndustryCase[];
  /** The page's heading, shown beside the industry's building. */
  children: ReactNode;
};

/** An industry's building and its cases, with a filter for what the AI is used for. */
export function CaseList({ slug, cases, children }: CaseListProps) {
  const [purpose, setPurpose] = useState<Purpose | null>(null);
  const shown = purpose ? cases.filter((item) => item.purpose === purpose) : cases;

  useEffect(() => {
    // /industries links here with the use its reader chose, such as #customers, or with one case, such as #case-123.
    const readHash = () => {
      const id = window.location.hash.slice(1);
      if (!document.getElementById(id) && cases.some((item) => `case-${item.id}` === id)) {
        // The filter hides the case, so the browser had nothing to scroll to.
        flushSync(() => setPurpose(null));
        document.getElementById(id)?.scrollIntoView();
        return;
      }
      if (isPurpose(id) && cases.some((item) => item.purpose === id)) setPurpose(id);
    };
    const frame = requestAnimationFrame(readHash);
    window.addEventListener("hashchange", readHash);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", readHash);
    };
  }, [cases]);

  return (
    <>
      <div className="industry-hero">
        {children}
        <div className={purpose ? "industry-scene is-night" : "industry-scene"}>
          <span className="skyline-sun" />
          <IndustryBuilding slug={slug} purposes={cases.map((item) => item.purpose)} lit={purpose} />
        </div>
      </div>
      <PurposeFilter cases={cases} purpose={purpose} onChange={setPurpose} />
      <div className="case-list">
        {shown.map((item) => <Case key={item.id} item={item} />)}
      </div>
    </>
  );
}
