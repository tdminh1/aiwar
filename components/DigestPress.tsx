import { ArrowLeft } from "lucide-react";
import { Bricolage_Grotesque, Newsreader } from "next/font/google";
import Link from "next/link";
import type { ReactNode } from "react";
import { formatWeekRange, issueNumber } from "@/lib/digest-format";
import { type Locale, localePath, translator } from "@/lib/i18n";
import type { WeeklyDigest } from "@/lib/types";

// Parts shared by the newsstand (/digest) and an open issue (/digest/[slug]).

// The narrow cut of the site's display face sets nameplates and headlines.
const headlineFont = Bricolage_Grotesque({
  subsets: ["latin", "vietnamese"],
  axes: ["wdth"],
  variable: "--font-headline",
});
const newsFont = Newsreader({ subsets: ["latin", "vietnamese"], variable: "--font-news" });

export const SOURCE_NAMES: Record<string, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  deepmind: "Google DeepMind",
};

export const weekTitle = (digest: Pick<WeeklyDigest, "week_start" | "week_end">, locale: Locale) =>
  `${translator(locale)("Tin AI tuần", "AI news,")} ${formatWeekRange(digest.week_start, digest.week_end, locale)}`;

/** The front-page headline, or the week for a digest without one. */
export const digestHeadline = (digest: WeeklyDigest, locale: Locale) =>
  digest.cover?.headline[locale] || weekTitle(digest, locale);

/** The headline, with model names such as "GPT-6" kept on one line. */
export function Headline({ digest, locale }: { digest: WeeklyDigest; locale: Locale }) {
  return digestHeadline(digest, locale)
    .split(/([^\s–]*-\d[^\s–]*)/)
    .map((part, index) => (index % 2 ? <span key={index} className="press-name">{part}</span> : part));
}

/** Page frame: the stand the papers lie on. An open issue links back to all of them. */
export function PressPage({ locale, children, inside = false }: { locale: Locale; children: ReactNode; inside?: boolean }) {
  return (
    <main className={`press ${headlineFont.variable} ${newsFont.variable}`} lang={locale}>
      <div className="press-width">
        {inside ? (
          <nav className="detail-nav" aria-label="Breadcrumb">
            <Link href={localePath("/digest", locale)}>
              <ArrowLeft size={14} /> {translator(locale)("Tất cả bản tin tuần", "All weekly digests")}
            </Link>
          </nav>
        ) : null}
        {children}
      </div>
    </main>
  );
}

/** Coloured band with the paper's name; its colour is the lab that made the headline. */
export function Nameplate({ digest, locale }: { digest: WeeklyDigest; locale: Locale }) {
  const t = translator(locale);
  const issue = issueNumber(digest.week_start);
  return (
    <>
      <p className="press-plate">AI War</p>
      <p className="press-dateline">
        {issue > 0 ? <span>{t("Số", "No.")} {issue}</span> : null}
        <span>{formatWeekRange(digest.week_start, digest.week_end, locale)}</span>
        <span>{digest.articles_considered} {t("bài", "stories")}</span>
      </p>
    </>
  );
}

/** How the week's stories split between the labs. */
export function SourceShare({ digest, locale }: { digest: WeeklyDigest; locale: Locale }) {
  const stats = Object.entries(digest.source_stats ?? {}).sort(([, a], [, b]) => b.count - a.count);
  if (!stats.length) return null;
  return (
    <ul className="press-share" aria-label={translator(locale)("Số bài của mỗi hãng", "Stories from each lab")}>
      {stats.map(([id, { count }]) => (
        <li key={id} data-source={id} style={{ flexGrow: count }}>
          <strong>{count}</strong> {SOURCE_NAMES[id] ?? id}
        </li>
      ))}
    </ul>
  );
}
