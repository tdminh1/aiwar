import Link from "next/link";
import { Headline, Nameplate, SourceShare } from "@/components/DigestPress";
import { SafeImage } from "@/components/SafeImage";
import { categoryName } from "@/lib/categories";
import { issueNumber } from "@/lib/digest-format";
import { type Locale, translator } from "@/lib/i18n";
import { digestPath } from "@/lib/routing";
import type { ArticleCategory, WeeklyDigestIssue } from "@/lib/types";

// Three front-page designs take turns, so neighbours on the stand differ.
const LAYOUTS = ["headline", "photo", "poster"] as const;

/** One issue on the newsstand: a portrait front page, or the wide current issue. */
export function DigestCover({ issue, locale, current = false }: { issue: WeeklyDigestIssue; locale: Locale; current?: boolean }) {
  const t = translator(locale);
  const { digest, lead } = issue;
  const layout = current ? "current" : LAYOUTS[Math.abs(issueNumber(digest.week_start)) % LAYOUTS.length];
  const inside = Object.entries(digest.category_summaries ?? {})
    .map(([id, entry]) => ({ id: id as ArticleCategory, count: entry.article_ids.length }))
    .filter(({ id }) => id !== "announcements")
    .sort((a, b) => b.count - a.count)
    .slice(0, current ? 6 : 2);

  return (
    <article className={`cover cover-${layout}`} data-source={lead?.source_id}>
      <Nameplate digest={digest} locale={locale} />
      <div className="cover-page">
        <h2 className="press-headline">
          <Link href={digestPath(digest, locale)}><Headline digest={digest} locale={locale} /></Link>
        </h2>
        <div className="press-photo">
          {lead?.thumbnail_url ? (
            <SafeImage
              src={lead.thumbnail_url}
              sizes={current ? "(max-width: 900px) 100vw, 640px" : "(max-width: 640px) 50vw, 300px"}
              loading={current ? "eager" : "lazy"}
            />
          ) : null}
        </div>
        <p className="cover-text" lang={digest.text_locale ?? "vi"}>{digest.overall_summary}</p>
        <div className="cover-foot">
          {inside.length ? (
            <p className="cover-inside">
              {inside.map(({ id, count }) => (
                <span key={id}>{categoryName(id, locale)} <b>{count}</b></span>
              ))}
            </p>
          ) : null}
          {current ? (
            <>
              <SourceShare digest={digest} locale={locale} />
              <span className="cover-open" aria-hidden="true">{t("Mở số báo này", "Open this issue")}</span>
            </>
          ) : null}
        </div>
      </div>
    </article>
  );
}
