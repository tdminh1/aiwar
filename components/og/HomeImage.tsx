import { FrontPage } from "@/components/og/FrontPage";
import { paperArtPicture } from "@/components/og/paper-art";
import { loadPhoto, shareImage } from "@/components/og/render";
import { getDigestIssues } from "@/lib/digest";
import { type Locale, translator } from "@/lib/i18n";
import { getPapers } from "@/lib/papers";
import { SITE_NAME } from "@/lib/seo";

/** The home page: what the site offers, next to its latest issue and top paper. */
export async function homeImage(locale: Locale) {
  const t = translator(locale);
  const [[issue], { papers }] = await Promise.all([getDigestIssues(locale), getPapers(locale)]);
  const [photo, paperArt] = await Promise.all([
    loadPhoto(issue?.lead?.thumbnail_url, 400, 300),
    papers[0] ? paperArtPicture(papers[0], 330, 400) : null,
  ]);

  return shareImage(
    <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", overflow: "hidden", background: "#ff6719", color: "#1e1f1f", fontFamily: "Text" }}>
      <div style={{ position: "absolute", left: 60, top: 0, width: 600, height: 630, display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <div style={{ display: "flex", fontFamily: "Headline", fontSize: 176, lineHeight: 1 }}>{SITE_NAME}</div>
        <div style={{ display: "flex", marginTop: 24, fontSize: 50, lineHeight: 1.2 }}>{t("Tin AI và paper mới, tóm\u00a0tắt bằng tiếng Việt", "AI news and new papers, clearly summarized")}</div>
      </div>
      {paperArt ? (
        <div style={{ position: "absolute", left: 890, top: 60, display: "flex", transform: "rotate(8deg)", boxShadow: "0 14px 34px rgba(25,26,27,0.32)" }}>
          <img src={paperArt} alt="" width={330} height={400} />
        </div>
      ) : null}
      {issue ? (
        <div style={{ position: "absolute", left: 690, top: 118, display: "flex", transform: "rotate(-4deg)" }}>
          <FrontPage digest={issue.digest} sourceId={issue.lead?.source_id} photo={photo} locale={locale} width={380} height={620} />
        </div>
      ) : null}
    </div>,
  );
}
