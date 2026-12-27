import type { Metadata } from "next";
import { DigestCover } from "@/components/DigestCover";
import { PressPage, SOURCE_NAMES } from "@/components/DigestPress";
import { getDigestIssues } from "@/lib/digest";
import { type Locale, localePath, translator } from "@/lib/i18n";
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

/** The /digest page, in either language: a newsstand with one front page per week. */
export async function DigestListView({ locale }: { locale: Locale }) {
  const t = translator(locale);
  const name = t("Tin AI hằng tuần", "Weekly AI news");
  const [current, ...older] = await getDigestIssues(locale);
  const untranslated = locale === "en" && [current, ...older].some((issue) => issue && !issue.digest.text_locale);
  const jsonLd = breadcrumbJsonLd([
    { name: SITE_NAME, path: localePath("/", locale) },
    { name, path: localePath("/digest", locale) },
  ]);

  return (
    <PressPage locale={locale}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <header className="stand-header">
        <h1>{name}</h1>
        <p>
          {t(
            "Mỗi thứ Hai một số báo: những gì OpenAI, Anthropic và Google DeepMind công bố trong tuần, do AI tóm tắt, kèm link tới bài gốc.",
            "A new issue every Monday: what OpenAI, Anthropic, and Google DeepMind published that week, summarized by AI with links to the original posts.",
          )}
        </p>
      </header>

      {current ? (
        <DigestCover issue={current} locale={locale} current />
      ) : (
        <p className="stand-empty">
          {t("Chưa có số báo nào. Số đầu tiên sẽ ra vào thứ Hai.", "No issues yet. The first one comes out on Monday.")}
        </p>
      )}

      {older.length ? (
        <section aria-labelledby="older-issues">
          <div className="stand-shelf">
            <h2 id="older-issues">{t("Các số trước", "Earlier issues")}</h2>
            <p>
              {t("Màu đầu báo là hãng có tin chính:", "The nameplate colour is the lab in the headline:")}
              {Object.entries(SOURCE_NAMES).map(([id, source]) => (
                <span key={id} data-source={id}>{source}</span>
              ))}
            </p>
          </div>
          {untranslated ? (
            <p className="stand-note">Some issues are still in Vietnamese; their English text is on the way.</p>
          ) : null}
          <div className="stand-grid">
            {older.map((issue) => (
              <DigestCover key={issue.digest.id} issue={issue} locale={locale} />
            ))}
          </div>
        </section>
      ) : null}
    </PressPage>
  );
}
