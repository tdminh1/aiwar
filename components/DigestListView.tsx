import type { Metadata } from "next";
import Link from "next/link";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { getWeeklyDigestList } from "@/lib/digest";
import { formatWeekRange } from "@/lib/digest-format";
import { type Locale, localePath, translator } from "@/lib/i18n";
import { digestPath } from "@/lib/routing";
import { absoluteUrl, breadcrumbJsonLd, DEFAULT_OG_IMAGE, pageAlternates, SITE_NAME } from "@/lib/seo";

export function digestListMetadata(locale: Locale): Metadata {
  const t = translator(locale);
  const title = t("Tin AI hằng tuần: OpenAI, Anthropic, Google DeepMind", "Weekly AI news: OpenAI, Anthropic, Google DeepMind");
  const description = t(
    "Tóm tắt tin AI mỗi tuần bằng tiếng Việt: mô hình mới, nghiên cứu, sản phẩm và an toàn AI từ OpenAI, Anthropic và Google DeepMind, kèm link bài gốc.",
    "A weekly summary of AI news from OpenAI, Anthropic, and Google DeepMind: new models, research, products, and AI safety, with links to the original posts.",
  );

  return {
    title,
    description,
    alternates: pageAlternates("/digest", locale),
    openGraph: {
      type: "website",
      url: absoluteUrl(localePath("/digest", locale)),
      siteName: SITE_NAME,
      locale: t("vi_VN", "en_US"),
      title,
      description,
      images: [absoluteUrl(localePath(DEFAULT_OG_IMAGE, locale))],
    },
    twitter: { card: "summary_large_image", title, description, images: [absoluteUrl(localePath(DEFAULT_OG_IMAGE, locale))] },
  };
}

/** The /digest page, in either language. */
export async function DigestListView({ locale }: { locale: Locale }) {
  const t = translator(locale);
  const name = t("Tin AI hằng tuần", "Weekly AI news");
  const digests = (await getWeeklyDigestList(locale)).filter((digest) => digest.status === "success");
  const jsonLd = breadcrumbJsonLd([
    { name: SITE_NAME, path: localePath("/", locale) },
    { name, path: localePath("/digest", locale) },
  ]);

  return (
    <main className="detail-shell" lang={locale}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <nav className="detail-nav" aria-label="Breadcrumb">
        <Link href={localePath("/", locale)}>AI War</Link>
        <span>/</span>
        <span>{name}</span>
        <LanguageSwitch />
      </nav>

      <div className="story-page">
        <header className="story-header">
          <div className="article-meta detail-meta">
            <span>{t("AI tóm tắt từ các bài đăng chính thức", "Summarized by AI from official posts")}</span>
          </div>
          <h1>{name}</h1>
          <p className="story-dek">
            {t(
              "Mỗi tuần một bản tóm tắt những gì OpenAI, Anthropic và Google DeepMind công bố, chia theo chủ đề và kèm link tới bài gốc.",
              "One summary a week of what OpenAI, Anthropic, and Google DeepMind published, grouped by topic with links to the original posts.",
            )}
          </p>
        </header>

        {digests.length === 0 ? (
          <section className="story-section">
            <h2>{t("Chưa có bản tin nào", "No digests yet")}</h2>
            <p>{t("Bản tin mới được đăng vào mỗi thứ Hai.", "A new one is published every Monday.")}</p>
          </section>
        ) : (
          <section className="digest-list">
            {digests.map((digest) => (
              <Link key={digest.id} className="digest-list-item" href={digestPath(digest, locale)}>
                <div className="digest-list-item-head">
                  <h2>{t("Tuần", "Week of")} {formatWeekRange(digest.week_start, digest.week_end, locale)}</h2>
                </div>
                <p lang={digest.text_locale ?? "vi"}>{digest.overall_summary}</p>
                <span className="digest-list-item-meta">
                  {digest.articles_considered} {t("bài viết", "articles")}
                  {t("", digest.text_locale ? "" : " · English version not ready yet")}
                </span>
              </Link>
            ))}
          </section>
        )}
      </div>
    </main>
  );
}
