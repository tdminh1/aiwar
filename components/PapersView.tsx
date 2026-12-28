import type { Metadata } from "next";
import { PapersClient } from "@/components/PapersClient";
import { FeedTopbar } from "@/components/FeedTopbar";
import { PaperBrain } from "@/components/PaperBrain";
import { TopicPapers } from "@/components/TopicPapers";
import { getReadArticleIds } from "@/lib/article-reads";
import { findTopic } from "@/lib/dair-topics";
import { type Locale, localePath, translator } from "@/lib/i18n";
import { FRESH_DAYS, getFreshPapers, getPapers, getTopicCounts, getTopicPapers, TOPIC_PAGE_SIZE } from "@/lib/papers";
import { paperTopicPath } from "@/lib/routing";
import { absoluteUrl, pageAlternates, SITE_NAME } from "@/lib/seo";
import { getAuthenticatedUser } from "@/lib/supabase/auth-server";

export type PapersSearchParams = Promise<Record<string, string | string[] | undefined>>;

async function readParams(searchParams: PapersSearchParams) {
  const { topic, page } = await searchParams;
  const number = Number(page);
  return { topic: typeof topic === "string" ? findTopic(topic) : null, page: Number.isInteger(number) && number > 0 && number < 10_000 ? number : 1 };
}

export async function papersMetadata(locale: Locale, searchParams: PapersSearchParams): Promise<Metadata> {
  const t = translator(locale);
  const { topic, page } = await readParams(searchParams);
  if (topic) {
    const name = topic[locale];
    const title = t(`Paper AI về ${name}`, `AI papers: ${name}`) + (page > 1 ? t(`, trang ${page}`, `, page ${page}`) : "");
    const description = t(
      `Các paper AI đáng đọc thuộc chủ đề ${name}, mới nhất trước, kèm link paper gốc và bản tóm tắt tiếng Việt.`,
      `AI papers worth reading about ${name.toLowerCase()}, newest first, with links to the originals and plain-English summaries.`,
    );
    const address = (language: Locale) => absoluteUrl(paperTopicPath(topic.slug, language, page));
    return {
      title,
      description,
      alternates: { canonical: address(locale), languages: { vi: address("vi"), en: address("en"), "x-default": address("vi") } },
      openGraph: { type: "website", url: address(locale), siteName: SITE_NAME, locale: t("vi_VN", "en_US"), title, description },
      twitter: { card: "summary_large_image", title, description },
    };
  }

  const title = t("Paper AI nổi bật mỗi tuần, tóm tắt tiếng Việt", "Top AI papers of the week, summarized");
  const description = t(
    "Mười paper AI đáng đọc mỗi tuần, giải thích dễ hiểu bằng tiếng Việt: vấn đề, cách làm, kết quả chính và hạn chế, kèm link paper gốc.",
    "Ten AI papers worth reading every week, explained in plain English: the problem, the approach, the main results, and the limitations, with links to the originals.",
  );

  return {
    title,
    description,
    alternates: pageAlternates("/papers", locale),
    openGraph: {
      type: "website",
      url: absoluteUrl(localePath("/papers", locale)),
      siteName: SITE_NAME,
      locale: t("vi_VN", "en_US"),
      title,
      description,
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

/** The /papers page, in either language. */
export async function PapersView({ locale, searchParams }: { locale: Locale; searchParams: PapersSearchParams }) {
  const [{ topic, page }, user, counts, fresh] = await Promise.all([
    readParams(searchParams),
    getAuthenticatedUser(),
    getTopicCounts(),
    getFreshPapers(locale),
  ]);
  const email = user ? user.email || translator(locale)("Thành viên", "Member") : null;
  const readIdsPromise = user ? getReadArticleIds(user.id, "papers") : [];
  // At the same place in both views, so the brain stays while the papers below it change.
  const top = (
    <>
      <FeedTopbar email={email} />
      <PaperBrain current={topic?.slug ?? null} counts={Object.fromEntries(counts)} fresh={fresh} freshDays={FRESH_DAYS} />
    </>
  );

  if (topic) {
    const [{ papers, total, failed }, readIds] = await Promise.all([getTopicPapers(topic.slug, page, locale), readIdsPromise]);
    return (
      <main className="feed-app">
        {top}
        <TopicPapers
          topic={topic.slug}
          papers={papers}
          page={page}
          pages={Math.ceil(total / TOPIC_PAGE_SIZE)}
          failed={failed}
          readIds={readIds}
        />
      </main>
    );
  }

  const [{ papers, failed }, readIds] = await Promise.all([getPapers(locale), readIdsPromise]);

  return (
    <main className="feed-app">
      {top}
      <PapersClient papers={papers} failed={failed} initialReadIds={readIds} email={email} />
    </main>
  );
}
