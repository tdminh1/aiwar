import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CaseList } from "@/components/CaseList";
import { CaseCredits, industriesTitle, IndustryPage } from "@/components/IndustriesView";
import { type Locale, localePath, translator } from "@/lib/i18n";
import { findIndustry, type Industry, type IndustryCase, inSentence } from "@/lib/industries";
import { getIndustries, getIndustryCases } from "@/lib/industry-cases";
import { industryPath } from "@/lib/routing";
import { absoluteUrl, breadcrumbJsonLd, compactText, pageAlternates, SITE_NAME } from "@/lib/seo";

/** "AI trong ngành bán lẻ và nhà hàng" or "AI in retail and restaurants". */
export function industryTitle(industry: Industry, locale: Locale) {
  return `${translator(locale)("AI trong ngành", "AI in")} ${inSentence(industry.name[locale])}`;
}

/** The first few companies, for a sentence such as "at Walmart, Etsy, and others". */
export const someCompanies = (cases: IndustryCase[], count = 3) => [...new Set(cases.map((item) => item.company))].slice(0, count).join(", ");

export async function industryMetadata(slug: string, locale: Locale): Promise<Metadata> {
  const industry = findIndustry(slug);
  const cases = industry ? await getIndustryCases(slug, locale) : [];
  if (!industry || !cases.length) return {};

  const t = translator(locale);
  const title = `${industryTitle(industry, locale)}: ${cases.length} ${t("ứng dụng thực tế", "real examples")}`;
  const description = compactText(
    t(
      `Xem ${someCompanies(cases)} và các doanh nghiệp khác dùng AI ra sao: vấn đề, cách làm và kết quả, tóm tắt bằng tiếng Việt.`,
      `See how ${someCompanies(cases)}, and others use AI: the problem, the solution, and the result, in short summaries.`,
    ),
    160,
  );

  return {
    title,
    description,
    alternates: pageAlternates(industryPath(slug, "vi"), locale),
    openGraph: {
      type: "website",
      url: absoluteUrl(industryPath(slug, locale)),
      siteName: SITE_NAME,
      locale: t("vi_VN", "en_US"),
      title,
      description,
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

/** The /industries/[slug] page, in either language. */
export async function IndustryView({ slug, locale }: { slug: string; locale: Locale }) {
  const t = translator(locale);
  const industry = findIndustry(slug);
  const industries = await getIndustries(locale);
  const cases = industries.find((item) => item.industry.slug === slug)?.cases;
  if (!industry || !cases) notFound();

  const title = industryTitle(industry, locale);
  const jsonLd = breadcrumbJsonLd([
    { name: SITE_NAME, path: localePath("/", locale) },
    { name: industriesTitle(locale), path: localePath("/industries", locale) },
    { name: industry.name[locale], path: industryPath(slug, locale) },
  ]);

  return (
    <IndustryPage locale={locale}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <nav className="detail-nav" aria-label="Breadcrumb">
        <Link href={localePath("/industries", locale)}>
          <ArrowLeft size={14} /> {t("Tất cả các ngành", "All industries")}
        </Link>
      </nav>
      <CaseList slug={slug} cases={cases}>
        <header className="industry-header">
          <h1>{title}</h1>
          <p>
            {t(
              `${cases.length} ví dụ có thật, từ ${someCompanies(cases)} và các doanh nghiệp khác.`,
              `${cases.length} real examples, from ${someCompanies(cases)}, and others.`,
            )}
          </p>
        </header>
      </CaseList>
      <CaseCredits locale={locale} />

      <nav className="industry-others" aria-labelledby="other-industries">
        <h2 id="other-industries">{t("Xem ngành khác", "Other industries")}</h2>
        <ul>
          {industries
            .filter((item) => item.industry.slug !== slug)
            .map((item) => (
              <li key={item.industry.slug}>
                <Link href={industryPath(item.industry.slug, locale)}>{item.industry.name[locale]}</Link>
              </li>
            ))}
        </ul>
      </nav>
    </IndustryPage>
  );
}
