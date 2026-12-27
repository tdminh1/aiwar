import { digestHeadline } from "@/components/DigestPress";
import { FrontPage, inkOf, PRESS } from "@/components/og/FrontPage";
import { loadPhoto, shareImage } from "@/components/og/render";
import { getDigestIssues, getWeeklyDigestPageData, leadArticleId } from "@/lib/digest";
import { formatWeekRange, issueNumber } from "@/lib/digest-format";
import { type Locale, translator } from "@/lib/i18n";
import { SITE_NAME } from "@/lib/seo";

/** One issue: its front page, laid out wide. */
export async function digestImage(slug: string, locale: Locale) {
  const data = await getWeeklyDigestPageData(slug, locale);
  if (!data) return digestListImage(locale);

  const t = translator(locale);
  const { digest, categories } = data;
  const leadId = leadArticleId(digest);
  const lead = categories.flatMap(({ articles }) => articles).find(({ id }) => id === leadId);
  const photo = await loadPhoto(lead?.thumbnail_url, 540, 304);
  const headline = digestHeadline(digest, locale);
  const fontSize = headline.length > 76 ? 54 : headline.length > 46 ? 66 : headline.length > 30 ? 76 : 88;

  return shareImage(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: PRESS.sheet, color: PRESS.ink, fontFamily: "Text" }}>
      <div style={{ display: "flex", justifyContent: "center", height: 156, paddingTop: 2, background: inkOf(lead?.source_id), color: "#fff", fontFamily: "Headline", fontSize: 140, lineHeight: 1 }}>
        {SITE_NAME}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", margin: "0 44px", padding: "13px 0 15px", borderBottom: `3px solid ${PRESS.ink}`, fontSize: 28, lineHeight: 1 }}>
        <div>{`${t("Số", "No.")} ${issueNumber(digest.week_start)}`}</div>
        <div>{formatWeekRange(digest.week_start, digest.week_end, locale)}</div>
        <div>{`${digest.articles_considered} ${t("bài", "stories")}`}</div>
      </div>
      <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "space-between", padding: "0 44px" }}>
        <div style={{ display: "flex", width: photo ? 548 : 1112, fontFamily: "Headline", fontSize: photo ? fontSize : 104, lineHeight: 1.08 }}>{headline}</div>
        {photo ? <img src={photo} alt="" width={540} height={304} /> : null}
      </div>
    </div>,
  );
}

/** The newsstand: the latest issues side by side, newest in front. */
export async function digestListImage(locale: Locale) {
  const t = translator(locale);
  const issues = (await getDigestIssues(locale)).slice(0, 3);
  const photos = await Promise.all(issues.map(({ lead }) => loadPhoto(lead?.thumbnail_url, 400, 300)));
  // Drawn back to front.
  const places = [
    { left: 742, top: 62, width: 400, turn: 2 },
    { left: 560, top: 128, width: 350, turn: -4 },
    { left: 905, top: 150, width: 350, turn: 7 },
  ];

  return shareImage(
    <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", overflow: "hidden", background: PRESS.stand, color: PRESS.ink, fontFamily: "Text" }}>
      <div style={{ position: "absolute", left: 60, top: 0, width: 480, height: 630, display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <div style={{ display: "flex", fontSize: 34 }}>{SITE_NAME}</div>
        <div style={{ display: "flex", marginTop: 14, fontFamily: "Headline", fontSize: 112, lineHeight: 1.02 }}>{t("Tin AI hằng\u00a0tuần", "Weekly AI\u00a0news")}</div>
        <div style={{ display: "flex", marginTop: 28, fontSize: 32, lineHeight: 1.35 }}>{t("Mỗi tuần một số báo về OpenAI, Anthropic, Google\u00a0DeepMind", "One issue a week on OpenAI, Anthropic, Google\u00a0DeepMind")}</div>
      </div>
      {issues
        .map(({ digest, lead }, index) => {
          const { left, top, width, turn } = places[index];
          return (
            <div key={digest.id} style={{ position: "absolute", left, top, display: "flex", transform: `rotate(${turn}deg)` }}>
              <FrontPage digest={digest} sourceId={lead?.source_id} photo={photos[index]} locale={locale} width={width} height={640} />
            </div>
          );
        })
        .reverse()}
    </div>,
  );
}
