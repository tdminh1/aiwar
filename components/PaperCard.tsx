import { Check } from "lucide-react";
import Link from "next/link";
import { PaperArt } from "@/components/PaperArt";
import { PAPER_TOPIC_NAMES, paperTopic } from "@/lib/paper-topic";
import { paperPath } from "@/lib/routing";
import type { PaperListItem } from "@/lib/types";

type PaperCardProps = {
  paper: PaperListItem;
  read?: boolean;
  /** Shown larger, with the problem the paper solves. */
  lead?: boolean;
  heading?: "h2" | "h3";
};

export function PaperCard({ paper, read = false, lead = false, heading: Heading = "h2" }: PaperCardProps) {
  return (
    <Link className={`paper-card ${lead ? "is-lead" : ""} ${read ? "is-read" : ""}`} href={paperPath(paper)}>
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
          <span>#{paper.rank}</span>
          <span>{PAPER_TOPIC_NAMES[paperTopic(paper)]}</span>
          {read ? (
            <span className="read-mark">
              <Check size={12} strokeWidth={2.5} />
              Đã đọc
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  );
}
