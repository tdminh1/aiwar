import { shareImage } from "@/components/og/render";
import { industryTitle, someCompanies } from "@/components/IndustryView";
import { type Locale, translator } from "@/lib/i18n";
import { findIndustry } from "@/lib/industries";
import { getIndustries, getIndustryCases } from "@/lib/industry-cases";
import { SITE_NAME } from "@/lib/seo";

const FRAME = { width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "52px 60px", background: "#fbfaf6", color: "#1e1f1f", fontFamily: "Text" } as const;

/** The /industries page: its question above the names of the industries. */
export async function industriesImage(locale: Locale) {
  const t = translator(locale);
  const industries = await getIndustries(locale);

  return shareImage(
    <div style={FRAME}>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", fontSize: 34 }}>{SITE_NAME}</div>
        <div style={{ display: "flex", marginTop: 14, fontFamily: "Headline", fontSize: 88, lineHeight: 1.06, textWrap: "balance" }}>
          {t("Ngành của bạn đang dùng AI vào việc gì?", "What is your industry using AI for?")}
        </div>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", rowGap: 8, columnGap: 40, fontSize: 32, color: "#a83c05" }}>
        {industries.slice(0, 8).map(({ industry }) => <div key={industry.slug} style={{ display: "flex" }}>{industry.name[locale]}</div>)}
      </div>
    </div>,
  );
}

/** An industry's page: its name, how many examples it has, and from whom. */
export async function industryImage(slug: string, locale: Locale) {
  const industry = findIndustry(slug);
  const cases = industry ? await getIndustryCases(slug, locale) : [];
  if (!industry || !cases.length) return industriesImage(locale);

  const t = translator(locale);
  return shareImage(
    <div style={FRAME}>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", fontSize: 34 }}>{SITE_NAME}</div>
        <div style={{ display: "flex", marginTop: 14, fontFamily: "Headline", fontSize: 104, lineHeight: 1.04, whiteSpace: "pre-wrap" }}>
          {/* Breaks before the industry's name rather than inside it. */}
          {industryTitle(industry, locale).replace("ngành ", "ngành\n")}
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 32 }}>
        <div style={{ display: "flex", fontFamily: "Headline", fontSize: 150, lineHeight: 0.8, color: "#ff6719" }}>{cases.length}</div>
        <div style={{ display: "flex", flex: 1, flexDirection: "column", fontSize: 34, lineHeight: 1.3 }}>
          <div style={{ display: "flex" }}>{t("ứng dụng thực tế", "real examples")}</div>
          <div style={{ display: "flex", color: "#6b6b69" }}>{someCompanies(cases)}…</div>
        </div>
      </div>
    </div>,
  );
}
