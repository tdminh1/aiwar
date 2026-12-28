import Link from "next/link";
import { DAIR_TOPICS, type DairTopic } from "@/lib/dair-topics";
import { type Locale, localePath, translator } from "@/lib/i18n";
import { paperTopicPath } from "@/lib/routing";

type PaperTopicNavProps = { current: DairTopic | null; counts: Map<string, number>; locale: Locale };

/** Switches /papers between the weekly lists and one topic. */
export function PaperTopicNav({ current, counts, locale }: PaperTopicNavProps) {
  const t = translator(locale);
  // Without counts the topics may still be empty, for instance before the first import.
  if (!counts.size && !current) return null;

  return (
    <nav className="paper-topics" aria-label={t("Chủ đề paper", "Paper topics")}>
      <Link href={localePath("/papers", locale)} aria-current={current ? undefined : "page"} scroll={false}>
        {t("Theo tuần", "By week")}
      </Link>
      {DAIR_TOPICS.map((topic) => (
        <Link key={topic.slug} href={paperTopicPath(topic.slug, locale)} aria-current={topic.slug === current ? "page" : undefined} scroll={false}>
          {topic[locale]}
          {counts.has(topic.slug) ? <small>{counts.get(topic.slug)?.toLocaleString(locale === "vi" ? "vi-VN" : "en-US")}</small> : null}
        </Link>
      ))}
    </nav>
  );
}
