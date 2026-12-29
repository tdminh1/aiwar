import { Rocket } from "@/components/Rocket";
import { sourceColor, steadyNumber } from "@/lib/source-colors";
import type { Article, Source } from "@/lib/types";

/** Stands in for the picture of an article that has none: a rocket of its source, on a path of its own. */
export function ArticleArt({ article, source }: { article: Article; source: Source | undefined }) {
  const pick = (salt: number, from: number, to: number) => from + steadyNumber(article.id, salt) * (to - from);
  const color = sourceColor(article.source_id);
  const [startX, endX, endY] = [pick(1, 10, 90), pick(2, 190, 250), pick(3, 92, 118)];
  const [bendX, bendY] = [startX + pick(4, 0, 40), endY + pick(5, 0, 20)];
  const angle = (Math.atan2(endY - bendY, endX - bendX) * 180) / Math.PI + 90;

  return (
    <span className="article-art" style={{ "--source": color } as React.CSSProperties} aria-hidden="true">
      <svg viewBox="0 0 320 220" preserveAspectRatio="xMidYMid slice">
        <circle cx={pick(6, 40, 280)} cy={pick(7, 150, 240)} r={pick(8, 70, 120)} fill={color} opacity="0.32" />
        <path d={`M${startX} 230Q${bendX} ${bendY} ${endX} ${endY}`} fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" strokeDasharray="1 13" />
        <g transform={`translate(${endX} ${endY}) rotate(${angle}) scale(1.9) translate(-10 -22)`}>
          <Rocket color={color} />
        </g>
      </svg>
      {source?.logo_path ? <img src={source.logo_path} alt="" /> : null}
    </span>
  );
}
