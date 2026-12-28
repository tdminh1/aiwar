import "server-only";

import { load } from "cheerio";
import { DAIR_TOPICS, type DairTopic } from "@/lib/dair-topics";
import { DAIR_ACADEMY_URL } from "@/lib/paper-format";
import { addPapers, arxivIdFromUrl, USER_AGENT } from "@/lib/papers";
import { createSupabaseServerClient } from "@/lib/supabase/server";

// DAIR.AI Academy sorts its papers by topic. As with the weekly list, only the
// choice of papers and their topics are used, never its texts.

const FETCH_TIMEOUT_MS = 12_000;
const TOPICS_AT_ONCE = 3;
/** Pages read per topic when there is much to catch up on; usually the first one is enough. */
const MAX_PAGES = 3;
/** The topics are read every six hours: the crawl itself runs every half hour. */
const HOURS_BETWEEN_READS = 6;

export type TopicCard = { name: string; url: string; arxivId: string; isMain: boolean };

/** The papers on a topic's page. Papers outside arXiv are left out: the page has no link to them. */
export function parseTopicPage(html: string, source: string): TopicCard[] {
  const $ = load(html);
  return $("a.ph-card")
    .map((_, element) => {
      const card = $(element);
      const arxivId = arxivIdFromUrl(new URL(card.attr("href") ?? "", DAIR_ACADEMY_URL).href);
      const name = card.find("h3").text().trim();
      if (!arxivId || !name) return null;
      // A card shows only the paper's main topic.
      return { name, arxivId, url: `https://arxiv.org/abs/${arxivId}`, isMain: card.find(".ph-cmeta span").last().text().trim() === source };
    })
    .get();
}

async function fetchTopicPage(source: string, page: number) {
  const response = await fetch(`${DAIR_ACADEMY_URL}?topic=${encodeURIComponent(source)}&page=${page}`, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    headers: { accept: "text/html", "user-agent": USER_AGENT },
  });
  if (!response.ok) throw new Error(`DAIR.AI Academy returned ${response.status} for ${source}`);
  const cards = parseTopicPage(await response.text(), source);
  // Every topic has far more than one page, so an empty first page means the page changed.
  if (page === 1 && !cards.length) throw new Error(`No papers found under ${source}; the page may have changed.`);
  return cards;
}

const withTopic = (topics: string[], topic: DairTopic, isMain: boolean) =>
  isMain ? [topic, ...topics.filter((other) => other !== topic)] : topics.includes(topic) ? topics : [...topics, topic];

/** Adds new papers of every topic and sorts the ones already stored. Returns null when it is not time to look. */
export async function importTopicPapers(now = new Date()) {
  if (now.getUTCHours() % HOURS_BETWEEN_READS) return null;

  const supabase = createSupabaseServerClient();
  const stored = new Map<string, string[]>();
  const found = new Map<string, TopicCard & { topics: string[] }>();
  let failed = 0;

  async function readTopic({ slug, source }: (typeof DAIR_TOPICS)[number]) {
    for (let page = 1; page <= MAX_PAGES; page += 1) {
      const cards = await fetchTopicPage(source, page);
      if (!cards.length) return;
      const { data, error } = await supabase.from("papers").select("url, topics").in("url", cards.map((card) => card.url));
      if (error) throw error;
      for (const row of data ?? []) stored.set(row.url as string, row.topics as string[]);

      for (const card of cards) {
        const topics = found.get(card.url)?.topics ?? stored.get(card.url) ?? [];
        found.set(card.url, { ...card, topics: withTopic(topics, slug, card.isMain) });
      }
      if (cards.every((card) => stored.get(card.url)?.includes(slug))) return;
    }
  }

  for (let index = 0; index < DAIR_TOPICS.length; index += TOPICS_AT_ONCE) {
    const results = await Promise.allSettled(DAIR_TOPICS.slice(index, index + TOPICS_AT_ONCE).map(readTopic));
    for (const result of results) {
      if (result.status === "fulfilled") continue;
      failed += 1;
      console.error("Could not read a paper topic:", result.reason);
    }
  }

  const papers = [...found.values()];
  const changed = papers.filter(({ url, topics }) => stored.has(url) && stored.get(url)?.join() !== topics.join());
  for (const { url, topics } of changed) {
    const { error } = await supabase.from("papers").update({ topics }).eq("url", url);
    if (error) throw error;
  }
  return { added: await addPapers(papers.filter(({ url }) => !stored.has(url))), sorted: changed.length, failed };
}
