"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { PurposeFilter, RESULT_NAMES } from "@/components/CaseList";
import { IndustryBuilding } from "@/components/IndustryBuilding";
import { useLocale } from "@/components/LocaleProvider";
import { countPurposes, findIndustry, inSentence, type IndustryCase, type Purpose, PURPOSES } from "@/lib/industries";
import { industryPath } from "@/lib/routing";

export type SkylineStory = Pick<IndustryCase, "id" | "company" | "title" | "result" | "resultBasis"> & { slug: string };

type SkylineProps = {
  /** What each industry's cases are about. */
  industries: { slug: string; purposes: Purpose[] }[];
  /** A few examples for each use, and for all of them together. */
  stories: Partial<Record<Purpose | "all", SkylineStory[]>>;
};

const USES_NAMED = 3;

/**
 * For the onNavigate of a link that ends in a #hash: loads its page in full.
 * When a new version of the site has been deployed since the page was opened, Next.js 16.5
 * reloads instead of navigating, and drops the hash (see fetchServerResponse in Next.js).
 */
function loadInFull(event: { preventDefault: () => void }, href: string) {
  if (!href.includes("#")) return;
  event.preventDefault();
  window.location.assign(href);
}

/** Every industry as a building and every case as a window; choosing a use lights up its cases. */
export function Skyline({ industries, stories }: SkylineProps) {
  const { locale, t } = useLocale();
  const [purpose, setPurpose] = useState<Purpose | null>(null);

  const cases = industries.flatMap(({ purposes }) => purposes.map((id) => ({ purpose: id })));
  const tallest = Math.max(...industries.map(({ purposes }) => purposes.length));
  const litIn = (purposes: Purpose[]) => (purpose ? purposes.filter((id) => id === purpose).length : purposes.length);
  const [first, second] = countPurposes(cases).sort((a, b) => b.count - a.count);
  const leaders = industries
    .map(({ slug, purposes }) => ({ name: inSentence(findIndustry(slug)!.name[locale]), count: litIn(purposes) }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 2)
    .filter(({ count }) => count);
  const use = (id: Purpose) => inSentence(PURPOSES[id][locale]);

  return (
    <>
      <PurposeFilter cases={cases} purpose={purpose} onChange={setPurpose} />

      <section className={purpose ? "skyline is-night" : "skyline"} aria-label={t("Các ngành", "Industries")}>
        <div className="skyline-street">
          <div className="skyline-sky" aria-hidden="true">
            <span className="skyline-sun" />
            <svg className="skyline-cloud" viewBox="0 0 120 40"><path d="M18 40a16 16 0 0 1 2-32 24 24 0 0 1 44-2 18 18 0 0 1 28 10 12 12 0 0 1 8 24z" /></svg>
            <svg className="skyline-cloud" viewBox="0 0 120 40"><path d="M18 40a16 16 0 0 1 2-32 24 24 0 0 1 44-2 18 18 0 0 1 28 10 12 12 0 0 1 8 24z" /></svg>
            <div className="skyline-plane">
              <svg viewBox="0 0 90 36"><path d="M4 6h9l9 11h48c9 0 16 4 16 7s-7 5-16 5H22C12 29 7 20 4 6z" fill="#fff6e0" /><path d="m38 23 16 0-18 12h-9z" fill="#ff6719" /><path d="M4 6h9l9 11h-9z" fill="#ff6719" /></svg>
            </div>
            <div className="skyline-road" />
            <div className="skyline-truck">
              <svg viewBox="0 0 70 34"><path d="M2 3h42v23H2z" fill="#ff6719" /><path d="M46 10h12l9 9v7H46z" fill="#fff6e0" /><path d="M50 13h7l5 6H50z" fill="#24303f" /><g fill="#24303f"><circle cx="14" cy="27" r="6" /><circle cx="55" cy="27" r="6" /></g></svg>
            </div>
          </div>

          <ul>
            {industries.map(({ slug, purposes }) => {
              const industry = findIndustry(slug)!;
              const lit = litIn(purposes);
              const top = countPurposes(purposes.map((id) => ({ purpose: id }))).sort((a, b) => b.count - a.count).slice(0, USES_NAMED);
              const href = `${industryPath(slug, locale)}${purpose && lit ? `#${purpose}` : ""}`;
              return (
                <li key={slug} className={lit ? undefined : "is-dark"}>
                  <Link
                    href={href}
                    onNavigate={(event) => loadInFull(event, href)}
                    aria-label={`${industry.name[locale]}: ${lit} ${t("ví dụ", "examples")}${purpose ? `, ${use(purpose)}` : ""}`}
                  >
                    <IndustryBuilding slug={slug} purposes={purposes} lit={purpose} tallest={tallest} />
                    <span className="skyline-name">{industry.short[locale]}</span>
                    <span className="skyline-count">{lit}</span>
                    <span className="skyline-card">
                      <strong>{industry.name[locale]}</strong>
                      {top.map(({ id, count }) => <span key={id}>{PURPOSES[id][locale]} <b>{count}</b></span>)}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
      <p className="skyline-key">
        {t(
          "Mỗi ô cửa sổ là một ví dụ có thật. Tòa nhà cao hơn nghĩa là AI War có nhiều ví dụ hơn về ngành đó, không có nghĩa ngành đó dùng AI nhiều hơn.",
          "Each window is one real example. A taller building means AI War has more examples from that industry, not that the industry uses more AI.",
        )}
      </p>

      <section className="stories">
        <header aria-live="polite">
          <h2>
            {purpose
              ? t(`${cases.filter((item) => item.purpose === purpose).length} ví dụ dùng AI cho ${use(purpose)}`, `${cases.filter((item) => item.purpose === purpose).length} examples of AI in ${use(purpose)}`)
              : t(`Nhiều ví dụ nhất là về ${use(first.id)}${second ? `, rồi đến ${use(second.id)}` : ""}`, `The most common use is ${use(first.id)}${second ? `, followed by ${use(second.id)}` : ""}`)}
          </h2>
          <p>
            {purpose
              ? `${t("Nhiều nhất ở ngành", "Most often in")} ${leaders.map(({ name, count }) => `${name} (${count})`).join(", ")}.`
              : t("Chọn một việc ở phía trên để xem ngành nào sáng đèn.", "Pick a use above to see which industries light up.")}
          </p>
        </header>
        <ul key={purpose}>
          {(stories[purpose ?? "all"] ?? []).map((story) => {
            const href = `${industryPath(story.slug, locale)}#case-${story.id}`;
            return (
              <li key={story.id}>
                <Link href={href} onNavigate={(event) => loadInFull(event, href)}>
                  <small>{findIndustry(story.slug)!.name[locale]}</small>
                  <h3>{story.title}</h3>
                  <p><b>{RESULT_NAMES[story.resultBasis][locale]}:</b> {story.result}</p>
                  <span>{t("Xem cách làm", "See how")} <ArrowRight size={15} /></span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
