import type { Metadata } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import Link from "next/link";
import type { ReactNode } from "react";
import { type Locale, localePath, translator } from "@/lib/i18n";
import { CASE_SOURCES } from "@/lib/industries";
import { getIndustries } from "@/lib/industry-cases";
import { industryPath } from "@/lib/routing";
import { absoluteUrl, breadcrumbJsonLd, pageAlternates, SITE_NAME } from "@/lib/seo";

const headlineFont = Bricolage_Grotesque({ subsets: ["latin", "vietnamese"], variable: "--font-headline" });

const COMPANIES_NAMED = 4;

export const industriesTitle = (locale: Locale) => translator(locale)("AI theo ngành", "AI by industry");

/** Page frame shared by the list of industries and an industry's page. */
export function IndustryPage({ locale, children }: { locale: Locale; children: ReactNode }) {
  return (
    <main className={`industry-page ${headlineFont.variable}`} lang={locale}>
      {children}
    </main>
  );
}

/** Where the cases come from and what their figures are worth. */
export function CaseCredits({ locale }: { locale: Locale }) {
  const t = translator(locale);
  const { "case-studies-ai": studies, "google-cloud": google } = CASE_SOURCES;
  return (
    <p className="case-credits">
      {t("Nguồn: ", "Sources: ")}
      <a href={studies.url} target="_blank" rel="noopener noreferrer">{studies.name}</a>
      {t(" và ", " and ")}
      <a href={google.url} target="_blank" rel="noopener noreferrer">{google.name}</a>
      {t(
        ". AI War dùng AI để tóm tắt, nên có thể có sai sót. Phần lớn số liệu do chính doanh nghiệp hoặc nhà cung cấp công nghệ công bố, hãy mở bài gốc để đối chiếu.",
        ". AI War uses AI to summarize them, so there may be mistakes. Most figures come from the companies themselves or their technology vendors; open the original to check them.",
      )}
    </p>
  );
}

export async function industriesMetadata(locale: Locale): Promise<Metadata> {
  const t = translator(locale);
  const title = t("Ứng dụng AI theo ngành: ví dụ thực tế từ doanh nghiệp", "AI by industry: real examples from companies");
  const description = t(
    "Doanh nghiệp bán lẻ, logistics, ngân hàng, y tế và nhiều ngành khác đang dùng AI thế nào: vấn đề, cách làm và kết quả, tóm tắt bằng tiếng Việt.",
    "How companies in retail, logistics, banking, healthcare, and other industries use AI: the problem, the solution, and the result, in short summaries.",
  );
  const hasCases = (await getIndustries(locale)).length > 0;

  return {
    title,
    description,
    ...(hasCases ? {} : { robots: { index: false, follow: true } }),
    alternates: pageAlternates("/industries", locale),
    openGraph: {
      type: "website",
      url: absoluteUrl(localePath("/industries", locale)),
      siteName: SITE_NAME,
      locale: t("vi_VN", "en_US"),
      title,
      description,
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

/** The /industries page, in either language: a directory with one line per industry. */
export async function IndustriesView({ locale }: { locale: Locale }) {
  const t = translator(locale);
  const industries = await getIndustries(locale);
  const jsonLd = breadcrumbJsonLd([
    { name: SITE_NAME, path: localePath("/", locale) },
    { name: industriesTitle(locale), path: localePath("/industries", locale) },
  ]);

  return (
    <IndustryPage locale={locale}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <header className="industry-header">
        <h1>{t("Ngành của bạn đang dùng AI vào việc gì?", "What is your industry using AI for?")}</h1>
        <p>
          {t(
            "Chọn một ngành để xem các doanh nghiệp có thật đã dùng AI ra sao và thu được gì.",
            "Pick an industry to see how real companies use AI and what they got out of it.",
          )}
        </p>
      </header>

      {industries.length ? (
        <>
          <ul className="industry-list">
            {industries.map(({ industry, cases }) => {
              const companies = [...new Set(cases.map((item) => item.company))];
              return (
                <li key={industry.slug}>
                  <Link href={industryPath(industry.slug, locale)}>
                    <h2>{industry.name[locale]}</h2>
                    <div>
                      <p>{cases[0].title}</p>
                      <small>{companies.slice(0, COMPANIES_NAMED).join(", ")}</small>
                    </div>
                    <span><strong>{cases.length}</strong> {t("ứng dụng", "examples")}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <CaseCredits locale={locale} />
        </>
      ) : (
        <p className="industry-empty">
          {t("Các ví dụ đầu tiên đang được tóm tắt. Bạn quay lại sau ít giờ nhé.", "The first examples are being summarized. Please check back in a few hours.")}
        </p>
      )}
    </IndustryPage>
  );
}
