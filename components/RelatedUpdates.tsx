import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { SafeImage } from "@/components/SafeImage";
import { articlePath, topicPath } from "@/lib/routing";
import type { Article, Source, Topic } from "@/lib/types";

type RelatedUpdatesProps = {
  articles: Article[];
  topics: Topic[];
  sources: Pick<Source, "id" | "name" | "logo_path">[];
  /** In the sheet, X already leads back to the feed and articles swap in place. */
  inSheet: boolean;
};

/** Where to go next at the end of an article: topics, then a compact grid of related articles. */
export function RelatedUpdates({ articles, topics, sources, inSheet }: RelatedUpdatesProps) {
  if (!articles.length && !topics.length) return null;

  return (
    <section className="story-section" aria-labelledby="related-updates">
      <div className="related-head">
        <h2 id="related-updates">Related updates</h2>
        {inSheet ? null : (
          <Link href="/feed">
            All articles
            <ArrowRight size={14} />
          </Link>
        )}
      </div>

      {topics.length ? (
        <div className="topic-chip-row related-topics">
          <span>Topics</span>
          {topics.map((topic) => (
            <Link key={topic.id} className="topic-chip" href={topicPath(topic)}>
              {topic.name}
            </Link>
          ))}
        </div>
      ) : null}

      {articles.length ? (
        <ul className="related-grid">
          {articles.map((article) => {
            const source = sources.find((item) => item.id === article.source_id);
            const logo = source?.logo_path || "/assets/aiwar-logo-mark.png";
            const date = article.published_at || article.created_at;

            return (
              <li key={article.id}>
                <Link className="related-card" href={articlePath(article)} replace={inSheet}>
                  <span className="related-card-img">
                    {article.thumbnail_url ? (
                      <SafeImage src={article.thumbnail_url} sizes="160px" loading="lazy" />
                    ) : (
                      <img className="related-card-logo" src={logo} alt="" />
                    )}
                  </span>
                  <span className="related-card-body">
                    <strong>{article.title}</strong>
                    <span className="related-card-meta">
                      <img src={logo} alt="" />
                      {source?.name || article.source_domain || "AI source"}
                      <span aria-hidden="true">·</span>
                      <time dateTime={date}>{formatShortDate(date)}</time>
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : null}
    </section>
  );
}

function formatShortDate(value: string) {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(value));
}
