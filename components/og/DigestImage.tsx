import { ImageResponse } from "next/og";
import { getWeeklyDigestPageData } from "@/lib/digest";
import { formatWeekRange } from "@/lib/digest-format";
import { type Locale, translator } from "@/lib/i18n";
import { SITE_NAME } from "@/lib/seo";

const size = { width: 1200, height: 630 };

export async function digestImage(slug: string, locale: Locale) {
  const t = translator(locale);
  const data = await getWeeklyDigestPageData(slug, locale);
  const title = data ? `${t("Tin AI tuần", "AI news,")} ${formatWeekRange(data.digest.week_start, data.digest.week_end, locale)}` : t("Tin AI hằng tuần", "Weekly AI news");

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#fbfaf6",
          color: "#2a2b2b",
          padding: 70,
          fontFamily: "Arial, sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 28 }}>
          <div style={{ color: "#ff6719", fontWeight: 800 }}>{SITE_NAME}</div>
          <div style={{ color: "#777" }}>OpenAI, Anthropic, Google DeepMind</div>
        </div>
        <div style={{ fontSize: 68, lineHeight: 1.06, fontWeight: 800, maxWidth: 980 }}>{title}</div>
        <div style={{ height: 10, width: 220, background: "#ff6719" }} />
      </div>
    ),
    size,
  );
}
