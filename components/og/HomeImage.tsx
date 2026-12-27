import { ImageResponse } from "next/og";
import { type Locale, translator } from "@/lib/i18n";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/seo";

const size = { width: 1200, height: 630 };

export function homeImage(locale: Locale) {
  const t = translator(locale);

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
          padding: 72,
          fontFamily: "Arial, sans-serif",
        }}
      >
        <div style={{ fontSize: 30, color: "#ff6719", fontWeight: 700 }}>{SITE_NAME}</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 70, lineHeight: 1.2, fontWeight: 800, maxWidth: 1000 }}>{t(SITE_TAGLINE, "AI news and new papers, clearly summarized")}</div>
          <div style={{ marginTop: 28, fontSize: 30, color: "#777" }}>{t("OpenAI, Anthropic, Google DeepMind và 10 paper AI nổi bật mỗi tuần", "OpenAI, Anthropic, Google DeepMind, and 10 top AI papers a week")}</div>
        </div>
        <div style={{ height: 10, width: 220, background: "#ff6719" }} />
      </div>
    ),
    size,
  );
}
