import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { categoryName } from "@/lib/categories";
import { getDigestNeighbors, getWeeklyDigestPageData } from "@/lib/digest";
import { formatWeekRange } from "@/lib/digest-format";
import { formatDate, type Locale, localePath, translator } from "@/lib/i18n";
import { digestPath, digestUrl } from "@/lib/routing";
import { absoluteUrl, breadcrumbJsonLd, compactText, organizationJsonLd, pageAlternates, SITE_NAME } from "@/lib/seo";
import type { WeeklyDigest, WeeklyDigestDetail } from "@/lib/types";

const weekTitle = (digest: WeeklyDigest, locale: Locale) =>
  `${translator(locale)("Tin AI tuần", "AI news,")} ${formatWeekRange(digest.week_start, digest.week_end, locale)}`;

function pageTitle({ digest, sourceStats }: WeeklyDigestDetail, locale: Locale) {
  const sources = sourceStats.map(({ source }) => source.name).join(", ");
  return sources ? `${weekTitle(digest, locale)}: ${sources}` : weekTitle(digest, locale);
}

const pageDescription = (digest: WeeklyDigest, locale: Locale) =>
  compactText(
    digest.overall_summary ||
      translator(locale)(
        "Tóm tắt tin AI trong tuần từ OpenAI, Anthropic và Google DeepMind.",
        "A summary of the week's AI news from OpenAI, Anthropic, and Google DeepMind.",
      ),
    160,
  );

export async function digestMetadata(slug: string, locale: Locale): Promise<Metadata> {
  const [data, english] = await Promise.all([
    getWeeklyDigestPageData(slug, locale),
    getWeeklyDigestPageData(slug, "en"),
  ]);
  if (!data) return {};

  const { digest } = data;
  const hasEnglish = Boolean(english?.digest.text_locale);
  const title = pageTitle(data, locale);
  const description = pageDescription(digest, locale);

  return {
    title,
    description,
    // An English page is for search engines only once its text is in English.
    ...(digest.status === "success" && (locale === "vi" || hasEnglish) ? {} : { robots: { index: false, follow: false } }),
    alternates: pageAlternates(digestPath(digest, "vi"), locale, hasEnglish),
    openGraph: {
      type: "article",
      url: digestUrl(digest, locale),
      siteName: SITE_NAME,
      locale: locale === "en" ? "en_US" : "vi_VN",
      title,
      description,
      publishedTime: digest.created_at,
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

/** The /digest/[slug] page, in either language. */
export async function DigestView({ slug, locale }: { slug: string; locale: Locale }) {
  const t = translator(locale);
  const [data, { newer, older }] = await Promise.all([getWeeklyDigestPageData(slug, locale), getDigestNeighbors(slug)]);
  if (!data) notFound();

  const { digest, sourceStats, categories } = data;
  const jsonLd = [
    organizationJsonLd(),
    breadcrumbJsonLd([
      { name: SITE_NAME, path: localePath("/", locale) },
      { name: t("Tin AI hằng tuần", "Weekly AI news"), path: localePath("/digest", locale) },
      { name: weekTitle(digest, locale), path: digestPath(digest, locale) },
    ]),
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: pageTitle(data, locale),
      description: pageDescription(digest, locale),
      image: [absoluteUrl(`${digestPath(digest, locale)}/opengraph-image`)],
      inLanguage: digest.text_locale ?? "vi",
      datePublished: digest.created_at,
      dateModified: digest.generated_at > digest.created_at ? digest.generated_at : digest.created_at,
      mainEntityOfPage: digestUrl(digest, locale),
      author: { "@type": "Organization", name: SITE_NAME, url: absoluteUrl("/") },
      publisher: { "@type": "Organization", name: SITE_NAME, url: absoluteUrl("/") },
    },
  ];

  return (
    <main className="detail-shell" lang={locale}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <nav className="detail-nav" aria-label="Breadcrumb">
        <Link href={localePath("/", locale)}>AI War</Link>
        <span>/</span>
        <Link href={localePath("/digest", locale)}>{t("Tin AI hằng tuần", "Weekly AI news")}</Link>
        <LanguageSwitch />
      </nav>

      <article className="story-page">
        <header className="story-header">
          <div className="article-meta detail-meta">
            <span>{digest.articles_considered} {t("bài viết", "articles")}</span>
            <span className="dot-sep">·</span>
            <time dateTime={digest.generated_at}>
              {t("Cập nhật", "Updated")} {formatDate(digest.generated_at, locale, { timeZone: "Asia/Ho_Chi_Minh" })}
            </time>
          </div>
          <h1>{weekTitle(digest, locale)}</h1>
          {digest.status === "failed" ? (
            <p className="story-dek digest-error-dek">
              {t("Bản tin tuần này chưa sẵn sàng.", "This week's digest is not ready yet.")}
            </p>
          ) : (
            <p className="story-dek" lang={digest.text_locale ?? "vi"}>{digest.overall_summary}</p>
          )}
          <p className="digest-disclaimer">
            {t(
              "AI tóm tắt từ các bài đăng trong tuần. Hãy đối chiếu với bài gốc khi cần độ chính xác.",
              digest.text_locale || digest.status === "failed"
                ? "Summarized by AI from the week's posts. Check the originals when accuracy matters."
                : "The English version of this digest is not ready yet, so its text is still in Vietnamese.",
            )}
          </p>
        </header>

        {sourceStats.length ? (
          <div className="digest-stats">
            {sourceStats.map(({ source, count }) => (
              <span key={source.id} className="src-chip digest-stat-chip">
                <span className={`source-dot ${source.id}`} />
                {source.name}
                <span className="digest-stat-count">{count}</span>
              </span>
            ))}
          </div>
        ) : null}

        {categories.map((category) => (
          <section key={category.category} className="story-section">
            <h2>{categoryName(category.category, locale)}</h2>
            <p lang={digest.text_locale ?? "vi"}>{category.summary}</p>
            <div className="related-list">
              {category.articles.map((article) => (
                // Public page: link to the original post, since /articles/* needs an account.
                <a key={article.id} className="related-item" href={article.url} target="_blank" rel="noopener noreferrer">
                  <span>{article.source_domain || article.author || t("Nguồn AI", "AI source")}</span>
                  <strong lang="en">{article.title}</strong>
                </a>
              ))}
            </div>
          </section>
        ))}

        {newer || older ? (
          <nav className="digest-pager" aria-label={t("Các tuần khác", "Other weeks")}>
            {older ? (
              <Link href={digestPath(older, locale)}>
                <span>{t("Tuần trước", "Previous week")}</span>
                <strong>{formatWeekRange(older.week_start, older.week_end, locale)}</strong>
              </Link>
            ) : null}
            {newer ? (
              <Link href={digestPath(newer, locale)} className="is-newer">
                <span>{t("Tuần sau", "Next week")}</span>
                <strong>{formatWeekRange(newer.week_start, newer.week_end, locale)}</strong>
              </Link>
            ) : null}
          </nav>
        ) : null}
      </article>
    </main>
  );
}
