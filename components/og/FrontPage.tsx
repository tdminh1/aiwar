import { digestHeadline } from "@/components/DigestPress";
import { formatWeekRange, issueNumber } from "@/lib/digest-format";
import { type Locale, translator } from "@/lib/i18n";
import { SITE_NAME } from "@/lib/seo";
import type { WeeklyDigest } from "@/lib/types";

// The nameplate colours of .press in app/globals.css.
const INKS: Record<string, string> = { openai: "#0a6b53", anthropic: "#a9431f", deepmind: "#1d4fae" };
export const PRESS = { ink: "#191a1b", sheet: "#f5f5f1", stand: "#d9dbd8" };
export const inkOf = (sourceId: string | undefined) => INKS[sourceId ?? ""] ?? PRESS.ink;

type FrontPageProps = { digest: WeeklyDigest; sourceId?: string; photo: string | null; locale: Locale; width: number; height: number };

/** A portrait front page, as on the newsstand, for share images. */
export function FrontPage({ digest, sourceId, photo, locale, width, height }: FrontPageProps) {
  const pad = Math.round(width * 0.055);
  const headline = digestHeadline(digest, locale);
  return (
    <div style={{ display: "flex", flexDirection: "column", width, height, background: PRESS.sheet, color: PRESS.ink, boxShadow: "0 14px 34px rgba(25,26,27,0.32)" }}>
      <div style={{ display: "flex", justifyContent: "center", padding: `${Math.round(width * 0.025)}px 0 ${Math.round(width * 0.045)}px`, background: inkOf(sourceId), color: "#fff", fontFamily: "Headline", fontSize: width * 0.25, lineHeight: 1 }}>
        {SITE_NAME}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", margin: `0 ${pad}px`, padding: `${Math.round(pad * 0.6)}px 0`, borderBottom: `2px solid ${PRESS.ink}`, fontSize: width * 0.05 }}>
        <div>{`${translator(locale)("Số", "No.")} ${issueNumber(digest.week_start)}`}</div>
        <div>{formatWeekRange(digest.week_start, digest.week_end, locale)}</div>
      </div>
      <div style={{ display: "flex", margin: `${Math.round(pad * 0.8)}px ${pad}px`, fontFamily: "Headline", fontSize: width * (headline.length > 48 ? 0.092 : 0.108), lineHeight: 1.1 }}>
        {headline}
      </div>
      {photo ? <img src={photo} alt="" width={width - pad * 2} height={Math.round((width - pad * 2) * 0.75)} style={{ margin: `0 ${pad}px`, objectFit: "cover" }} /> : null}
    </div>
  );
}
