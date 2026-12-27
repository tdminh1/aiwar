import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Headline, Nameplate, PressPage, SOURCE_NAMES, SourceShare, weekTitle } from "@/components/DigestPress";
import { SafeImage } from "@/components/SafeImage";
import { categoryName } from "@/lib/categories";
import { getDigestNeighbors, getWeeklyDigestPageData, leadArticleId } from "@/lib/digest";
import { issueNumber } from "@/lib/digest-format";
import { formatDate, type Locale, localePath, translator } from "@/lib/i18n";
import { digestPath, digestUrl } from "@/lib/routing";
import { absoluteUrl, breadcrumbJsonLd, compactText, organizationJsonLd, pageAlternates, SITE_NAME } from "@/lib/seo";
import type { WeeklyDigest, WeeklyDigestDetail } from "@/lib/types";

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

  const { digest, categories } = data;
  const leadId = leadArticleId(digest);
  const lead = categories.flatMap((category) => category.articles).find((article) => article.id === leadId);
  const textLang = digest.text_locale ?? "vi";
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
    <PressPage locale={locale} inside>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <article className="issue" data-source={lead?.source_id}>
        <header>
          <Nameplate digest={digest} locale={locale} />
          <h1 className="press-headline"><Headline digest={digest} locale={locale} /></h1>
        </header>

        <div className="issue-front">
          {lead?.thumbnail_url ? (
            <figure>
              <div className="press-photo">
                <SafeImage src={lead.thumbnail_url} sizes="(max-width: 900px) 100vw, 640px" />
              </div>
              <figcaption>
                <a href={lead.url} target="_blank" rel="noopener noreferrer" lang="en">{lead.title}</a>
                <span>{t("Ảnh:", "Image:")} {SOURCE_NAMES[lead.source_id] ?? lead.source_domain}</span>
              </figcaption>
            </figure>
          ) : null}
          <div className="issue-lead">
            {digest.status === "failed" ? (
              <p>{t("Bản tin tuần này chưa sẵn sàng.", "This week's digest is not ready yet.")}</p>
            ) : (
              <p lang={textLang}>{digest.overall_summary}</p>
            )}
            <p className="issue-note">
              {t(
                "AI tóm tắt từ các bài đăng trong tuần. Hãy đối chiếu với bài gốc khi cần độ chính xác.",
                digest.text_locale || digest.status === "failed"
                  ? "Summarized by AI from the week's posts. Check the originals when accuracy matters."
                  : "The English version of this digest is not ready yet, so its text is still in Vietnamese.",
              )}{" "}
              {t("Cập nhật", "Updated")}{" "}
              <time dateTime={digest.generated_at}>{formatDate(digest.generated_at, locale, { timeZone: "Asia/Ho_Chi_Minh" })}</time>
            </p>
          </div>
        </div>

        <SourceShare digest={digest} locale={locale} />

        {categories.length > 1 ? (
          <nav className="issue-contents" aria-label={t("Trong số này", "In this issue")}>
            {categories.map(({ category, articles }) => (
              <a key={category} href={`#${category}`}>{categoryName(category, locale)} <b>{articles.length}</b></a>
            ))}
          </nav>
        ) : null}

        {categories.map((category) => {
          // The front page already shows the lead story's picture.
          const pictured = category.articles.find((article) => article.thumbnail_url && article.id !== leadId);
          const stories = pictured
            ? [pictured, ...category.articles.filter((article) => article !== pictured)]
            : category.articles;
          return (
            <section key={category.category} id={category.category} className="issue-section">
              <div className="issue-section-text">
                <h2>{categoryName(category.category, locale)}</h2>
                <p lang={textLang}>{category.summary}</p>
              </div>
              <ul className="issue-stories">
                {stories.map((article) => (
                  <li key={article.id} data-source={article.source_id}>
                    {/* Public page: link to the original post, since /articles/* needs an account. */}
                    <a href={article.url} target="_blank" rel="noopener noreferrer">
                      {article === pictured ? (
                        <div className="press-photo">
                          <SafeImage src={article.thumbnail_url!} sizes="(max-width: 640px) 100vw, 384px" loading="lazy" />
                        </div>
                      ) : null}
                      <span>{SOURCE_NAMES[article.source_id] ?? article.source_domain ?? t("Nguồn AI", "AI source")}</span>
                      <strong lang="en">{article.title}</strong>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </article>

      {newer || older ? (
        <nav className="issue-pager" aria-label={t("Các số khác", "Other issues")}>
          {[older, newer].map((digest, index) =>
            digest ? (
              <Link key={digest.id} href={digestPath(digest, locale)} className={index ? "is-newer" : undefined}>
                <span>
                  {index ? t("Số sau", "Next issue") : t("Số trước", "Previous issue")} ({t("số", "no.")} {issueNumber(digest.week_start)})
                </span>
                <strong><Headline digest={digest} locale={locale} /></strong>
              </Link>
            ) : null,
          )}
        </nav>
      ) : null}
    </PressPage>
  );
}
