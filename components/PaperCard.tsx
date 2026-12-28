import { Check } from "lucide-react";
import Link from "next/link";
import { PaperArt } from "@/components/PaperArt";
import { topicName } from "@/lib/dair-topics";
import { formatDate, type Locale, translator } from "@/lib/i18n";
import { PAPER_TOPIC_NAMES, paperTopic } from "@/lib/paper-topic";
import { paperPath } from "@/lib/routing";
import type { PaperListItem } from "@/lib/types";

type PaperCardProps = {
  paper: PaperListItem;
  read?: boolean;
  /** Shown larger, with the problem the paper solves. */
  lead?: boolean;
  heading?: "h2" | "h3";
  locale: Locale;
};

export function PaperCard({ paper, read = false, lead = false, heading: Heading = "h2", locale }: PaperCardProps) {
  return (
    <Link className={`paper-card ${lead ? "is-lead" : ""} ${read ? "is-read" : ""}`} href={paperPath(paper, locale)}>
      <PaperArt paper={paper} />
      <div className="paper-card-body">
        {paper.headline ? (
          <>
            <Heading>{paper.headline}</Heading>
            <p className="paper-card-title" lang="en">{paper.title}</p>
            {lead && paper.problem ? <p className="paper-card-text">{paper.problem}</p> : null}
          </>
        ) : (
          <>
            <Heading lang="en">{paper.title}</Heading>
            {paper.abstract ? <p className="paper-card-text" lang="en">{paper.abstract}</p> : null}
          </>
        )}
        <div className="article-meta">
          {paper.rank !== null ? (
            <span>#{paper.rank}</span>
          ) : paper.published_at ? (
            <time dateTime={paper.published_at}>{formatDate(paper.published_at, locale, { timeZone: "UTC" })}</time>
          ) : null}
          <span>{paper.topics.length ? topicName(paper.topics[0], locale) : PAPER_TOPIC_NAMES[paperTopic(paper)][locale]}</span>
          {read ? (
            <span className="read-mark">
              <Check size={12} strokeWidth={2.5} />
              {translator(locale)("Đã đọc", "Read")}
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  );
}
