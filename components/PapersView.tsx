import type { Metadata } from "next";
import { PapersClient } from "@/components/PapersClient";
import { getReadArticleIds } from "@/lib/article-reads";
import { type Locale, localePath, translator } from "@/lib/i18n";
import { getPapers } from "@/lib/papers";
import { absoluteUrl, DEFAULT_OG_IMAGE, pageAlternates, SITE_NAME } from "@/lib/seo";
import { getAuthenticatedUser } from "@/lib/supabase/auth-server";

export function papersMetadata(locale: Locale): Metadata {
  const t = translator(locale);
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
      images: [absoluteUrl(localePath(DEFAULT_OG_IMAGE, locale))],
    },
    twitter: { card: "summary_large_image", title, description, images: [absoluteUrl(localePath(DEFAULT_OG_IMAGE, locale))] },
  };
}

/** The /papers page, in either language. */
export async function PapersView({ locale }: { locale: Locale }) {
  const user = await getAuthenticatedUser();
  const [{ papers, failed }, readIds] = await Promise.all([
    getPapers(locale),
    user ? getReadArticleIds(user.id, "papers") : [],
  ]);

  return (
    <main className="feed-app">
      <PapersClient papers={papers} failed={failed} initialReadIds={readIds} email={user ? user.email || translator(locale)("Thành viên", "Member") : null} />
    </main>
  );
}
