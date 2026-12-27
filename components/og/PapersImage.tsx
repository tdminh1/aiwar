import { paperArtPicture } from "@/components/og/paper-art";
import { shareImage } from "@/components/og/render";
import { type Locale, translator } from "@/lib/i18n";
import { paperTopic } from "@/lib/paper-topic";
import { getPapers } from "@/lib/papers";
import { SITE_NAME } from "@/lib/seo";
import type { PaperListItem } from "@/lib/types";

const TILE = { width: 300, height: 270 };

/** This week's papers with different subjects first, so the covers differ. */
function variedPapers(papers: PaperListItem[], count: number) {
  const week = papers.filter((paper) => paper.week_start === papers[0].week_start);
  const firsts = week.filter((paper, index) => week.findIndex((other) => paperTopic(other) === paperTopic(paper)) === index);
  return [...firsts, ...week.filter((paper) => !firsts.includes(paper))].slice(0, count);
}

/** The /papers page: covers of this week's papers under its title. */
export async function papersImage(locale: Locale) {
  const t = translator(locale);
  const { papers } = await getPapers(locale);
  const pictures = await Promise.all(variedPapers(papers, 4).map((paper) => paperArtPicture(paper, TILE.width, TILE.height)));

  return shareImage(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#fbfaf6", color: "#1e1f1f", fontFamily: "Text" }}>
      <div style={{ display: "flex", flex: 1, flexDirection: "column", justifyContent: "center", padding: "0 60px" }}>
        <div style={{ display: "flex", fontSize: 34 }}>{SITE_NAME}</div>
        <div style={{ display: "flex", marginTop: 8, fontFamily: "Headline", fontSize: 116, lineHeight: 1.05 }}>{t("10 paper AI mỗi tuần", "10 AI papers a week")}</div>
        <div style={{ display: "flex", marginTop: 16, fontSize: 36 }}>{t("Giải thích dễ hiểu bằng tiếng Việt, kèm paper gốc", "Explained in plain English, with the originals")}</div>
      </div>
      <div style={{ display: "flex" }}>
        {pictures.map((picture, index) => <img key={index} src={picture} alt="" {...TILE} />)}
      </div>
    </div>,
  );
}
