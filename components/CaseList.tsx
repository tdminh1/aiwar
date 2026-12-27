"use client";

import { ArrowUpRight } from "lucide-react";
import { useState } from "react";
import { useLocale } from "@/components/LocaleProvider";
import type { Locale } from "@/lib/i18n";
import { CASE_SOURCES, type IndustryCase, type Purpose, PURPOSES, type Reporter, type ResultBasis } from "@/lib/industries";

const RESULT_NAMES: Record<ResultBasis, Record<Locale, string>> = {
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
    <article className="case">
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

/** An industry's cases, with a filter for what the AI is used for. */
export function CaseList({ cases }: { cases: IndustryCase[] }) {
  const { locale, t } = useLocale();
  const [purpose, setPurpose] = useState<Purpose | null>(null);
  const purposes = (Object.keys(PURPOSES) as Purpose[])
    .map((id) => ({ id, count: cases.filter((item) => item.purpose === id).length }))
    .filter(({ count }) => count);
  const shown = purpose ? cases.filter((item) => item.purpose === purpose) : cases;

  return (
    <>
      {purposes.length > 1 ? (
        <div className="case-filters" role="group" aria-label={t("Lọc theo việc AI làm", "Filter by what the AI does")}>
          <button type="button" aria-pressed={!purpose} onClick={() => setPurpose(null)}>
            {t("Tất cả", "All")} <span>{cases.length}</span>
          </button>
          {purposes.map(({ id, count }) => (
            <button key={id} type="button" aria-pressed={purpose === id} onClick={() => setPurpose(id)}>
              {PURPOSES[id][locale]} <span>{count}</span>
            </button>
          ))}
        </div>
      ) : null}
      <div className="case-list">
        {shown.map((item) => <Case key={item.id} item={item} />)}
      </div>
    </>
  );
}
