import { ImageResponse } from "next/og";
import { getWeeklyDigestPageData } from "@/lib/digest";
import { formatWeekRange, issueNumber } from "@/lib/digest-format";
import { type Locale, translator } from "@/lib/i18n";
import { SITE_NAME } from "@/lib/seo";

// The nameplate colours of .press in app/globals.css.
const INKS: Record<string, string> = { openai: "#0a6b53", anthropic: "#a9431f", deepmind: "#1d4fae" };

const size = { width: 1200, height: 630 };

export async function digestImage(slug: string, locale: Locale) {
  const t = translator(locale);
  const data = await getWeeklyDigestPageData(slug, locale);
  const digest = data?.digest;
  const week = digest ? `${t("Tin AI tuần", "AI news,")} ${formatWeekRange(digest.week_start, digest.week_end, locale)}` : t("Tin AI hằng tuần", "Weekly AI news");
  const lead = data?.categories.flatMap(({ articles }) => articles).find(({ id }) => id === digest?.cover?.article_id);
  const ink = INKS[lead?.source_id ?? ""] ?? "#191a1b";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: "#f5f5f1",
          color: "#191a1b",
          fontFamily: "Arial, sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "center", padding: "22px 0 26px", background: ink, color: "#fff", fontSize: 120, lineHeight: 1, fontWeight: 800 }}>
          {SITE_NAME}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", margin: "0 60px", padding: "18px 0", borderBottom: "2px solid #191a1b", fontSize: 28 }}>
          <div>{digest ? `${t("Số", "No.")} ${issueNumber(digest.week_start)}` : ""}</div>
          <div>{digest?.cover ? week : "OpenAI, Anthropic, Google DeepMind"}</div>
        </div>
        <div style={{ display: "flex", flex: 1, alignItems: "center", margin: "0 60px", fontSize: 72, lineHeight: 1.14, fontWeight: 800 }}>
          {digest?.cover?.headline[locale] ?? week}
        </div>
      </div>
    ),
    size,
  );
}
