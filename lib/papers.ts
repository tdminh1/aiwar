import "server-only";

import { cache } from "react";

import { load } from "cheerio";
import { XMLParser } from "fast-xml-parser";

import type { Locale } from "@/lib/i18n";
import { withoutLatex } from "@/lib/paper-format";
import { compactText } from "@/lib/seo";
import { createSupabaseServerClient, hasSupabaseServerEnv } from "@/lib/supabase/server";
import { getTranslations } from "@/lib/translations";
import type { NextPaper, Paper, PaperListItem } from "@/lib/types";

// DAIR.AI's weekly list tells us which papers to follow and in what order. The
// repository has no license, so its descriptions are never stored: titles,
// authors, and abstracts come from arXiv or the paper's own page.
const LIST_URL = "https://raw.githubusercontent.com/dair-ai/AI-Papers-of-the-Week/main/years";
const ARXIV_API_URL = "https://export.arxiv.org/api/query";
const USER_AGENT = "AIWarBot/0.1 (+https://github.com/tdminh1/aiwar)";
const FETCH_TIMEOUT_MS = 12_000;

export const WEEKS_SHOWN = 8;
const PAPERS_PER_WEEK = 10;
const LIST_ABSTRACT_CHARS = 320;

const PAPER_COLUMNS =
  "id, url, arxiv_id, title, authors, abstract, pdf_url, week_start, week_end, rank, published_at";

type ListedPaper = {
  name: string;
  url: string;
  arxivId: string | null;
  weekStart: string;
  weekEnd: string;
  rank: number;
};

type PaperDetails = Pick<Paper, "title" | "authors" | "abstract" | "published_at">;

/** arXiv id of a paper link. DAIR.AI's own paper pages end in the arXiv id too. */
export function arxivIdFromUrl(value: string) {
  const url = new URL(value);
  const host = url.hostname.replace(/^www\./, "");
  if (!["arxiv.org", "export.arxiv.org", "academy.dair.ai", "huggingface.co", "alphaxiv.org"].includes(host)) return null;
  return url.pathname.match(/(?:^|[/-])(\d{4}\.\d{4,5})(?:v\d+)?(?:\.pdf)?\/?$/)?.[1] ?? null;
}

/** Turns "December 14 - December 20" from a year's list into ISO dates. */
function weekDates(from: string, to: string, year: number, opensYear: boolean) {
  const day = (value: string, inYear: number) => new Date(`${value}, ${inYear} UTC`);

  // A week across New Year either opens this year's list or closes it.
  const crossesYear = day(from, year) > day(to, year);
  const startYear = crossesYear && opensYear ? year - 1 : year;
  const start = day(from, startYear);
  const end = day(to, crossesYear ? startYear + 1 : startYear);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null;
  return { weekStart: start.toISOString().slice(0, 10), weekEnd: end.toISOString().slice(0, 10) };
}

/** Reads one year page of the list: a heading per week, then a table row per paper. */
export function parseWeeklyList(markdown: string, today = new Date()): ListedPaper[] {
  const papers: ListedPaper[] = [];

  const sections = markdown.split(/^## /m).slice(1);

  for (const [index, section] of sections.entries()) {
    const heading = section.match(/\(([A-Z][a-z]+ \d{1,2})\s*[-–]\s*([A-Z][a-z]+ \d{1,2})\)\s*[-–]\s*(\d{4})/);
    // Newest week first, so the oldest is last. A lone week is judged by the calendar.
    const opensYear =
      sections.length > 1
        ? index === sections.length - 1
        : Boolean(heading) && new Date(`${heading?.[1]}, ${heading?.[3]} UTC`) > today;
    const dates = heading && weekDates(heading[1], heading[2], Number(heading[3]), opensYear);
    if (!dates) continue;

    for (const row of section.split("\n")) {
      const item = row.match(/^\|\s*(\d+)\)\s*\*\*(.+?)\*\*/);
      const link = row.match(/\[Paper\]\((https?:\/\/[^)\s]+)\)/i)?.[1];
      if (!item || !link || !URL.canParse(link)) continue;

      const arxivId = arxivIdFromUrl(link);
      papers.push({
        name: item[2].trim(),
        url: arxivId ? `https://arxiv.org/abs/${arxivId}` : link,
        arxivId,
        rank: Number(item[1]),
        ...dates,
      });
    }
  }

  return papers;
}

async function fetchYear(year: number, today: Date) {
  const response = await fetch(`${LIST_URL}/${year}.md`, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    headers: { "user-agent": USER_AGENT },
  });
  // A new year's page appears with its first list.
  if (response.status === 404) return [];
  if (!response.ok) throw new Error(`The weekly paper list returned ${response.status}`);
  return parseWeeklyList(await response.text(), today);
}

const weeksOf = (papers: ListedPaper[]) => [...new Set(papers.map((paper) => paper.weekStart))].sort().reverse();

async function latestListedPapers() {
  const today = new Date();
  let papers = await fetchYear(today.getUTCFullYear(), today);
  if (weeksOf(papers).length < WEEKS_SHOWN) {
    papers = [...papers, ...(await fetchYear(today.getUTCFullYear() - 1, today))];
  }

  const weeks = weeksOf(papers).slice(0, WEEKS_SHOWN);
  // An empty result means the list changed format; fail instead of reporting success.
  if (!weeks.length) throw new Error("No papers found in the weekly list; its format may have changed.");

  // A paper listed twice keeps its most recent week.
  const byUrl = new Map<string, ListedPaper>();
  for (const paper of papers) {
    if (!weeks.includes(paper.weekStart)) continue;
    const known = byUrl.get(paper.url);
    if (!known || known.weekStart < paper.weekStart) byUrl.set(paper.url, paper);
  }
  return [...byUrl.values()];
}

const xml = new XMLParser({ ignoreAttributes: true, parseTagValue: false, isArray: (name) => name === "entry" || name === "author" });

const oneLine = (value: unknown) => (typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "");

export function parseArxivFeed(body: string) {
  const details = new Map<string, PaperDetails>();
  const feed = xml.parse(body) as { feed?: { entry?: Array<Record<string, unknown>> } };

  for (const entry of feed.feed?.entry ?? []) {
    const id = oneLine(entry.id).match(/abs\/(\d{4}\.\d{4,5})/)?.[1];
    const title = oneLine(entry.title);
    if (!id || !title) continue;
    const authors = (entry.author as Array<{ name?: unknown }> | undefined) ?? [];
    details.set(id, {
      title,
      authors: authors.map((author) => oneLine(author.name)).filter(Boolean),
      abstract: oneLine(entry.summary) || null,
      published_at: oneLine(entry.published) || null,
    });
  }
  return details;
}

async function fetchArxivDetails(ids: string[]) {
  if (!ids.length) return new Map<string, PaperDetails>();
  const response = await fetch(`${ARXIV_API_URL}?id_list=${ids.join(",")}&max_results=${ids.length}`, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    headers: { "user-agent": USER_AGENT },
  });
  if (!response.ok) throw new Error(`arXiv returned ${response.status}`);
  return parseArxivFeed(await response.text());
}

/** Details for a paper published outside arXiv, from its page's own metadata. */
async function fetchPageDetails(paper: ListedPaper): Promise<PaperDetails> {
  const fallback: PaperDetails = { title: paper.name, authors: [], abstract: null, published_at: null };
  try {
    const response = await fetch(paper.url, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: { accept: "text/html", "user-agent": USER_AGENT },
    });
    if (!response.ok || !response.headers.get("content-type")?.includes("html")) return fallback;

    const $ = load(await response.text());
    const meta = (name: string) => oneLine($(`meta[name="${name}"], meta[property="${name}"]`).first().attr("content"));
    return {
      title: meta("citation_title") || meta("og:title") || paper.name,
      authors: $('meta[name="citation_author"]')
        .map((_, element) => oneLine($(element).attr("content")))
        .get()
        .filter(Boolean),
      abstract: meta("citation_abstract") || meta("og:description") || meta("description") || null,
      published_at: null,
    };
  } catch {
    return fallback;
  }
}

/** Saves papers from the latest weekly lists that are not stored yet. */
export async function importPapers() {
  const supabase = createSupabaseServerClient();
  const listed = await latestListedPapers();

  const stored = await supabase.from("papers").select("url").in("url", listed.map((paper) => paper.url));
  if (stored.error) throw stored.error;
  const known = new Set((stored.data ?? []).map((row) => row.url as string));
  const missing = listed.filter((paper) => !known.has(paper.url));
  if (!missing.length) return { listed: listed.length, added: 0 };

  const [arxiv, pages] = await Promise.all([
    fetchArxivDetails(missing.flatMap((paper) => paper.arxivId ?? [])),
    Promise.all(
      missing
        .filter((paper) => !paper.arxivId)
        .map(async (paper) => [paper.url, await fetchPageDetails(paper)] as const),
    ).then((entries) => new Map(entries)),
  ]);

  const rows = missing.flatMap((paper) => {
    // A paper arXiv does not return yet is left for the next run.
    const details = paper.arxivId ? arxiv.get(paper.arxivId) : pages.get(paper.url);
    if (!details) return [];
    return {
      ...details,
      url: paper.url,
      arxiv_id: paper.arxivId,
      pdf_url: paper.arxivId ? `https://arxiv.org/pdf/${paper.arxivId}` : null,
      week_start: paper.weekStart,
      week_end: paper.weekEnd,
      rank: paper.rank,
    };
  });

  if (rows.length) {
    const { error } = await supabase.from("papers").upsert(rows, { onConflict: "url", ignoreDuplicates: true });
    if (error) throw error;
  }
  return { listed: listed.length, added: rows.length };
}

const readable = (paper: Paper): Paper => ({
  ...paper,
  title: withoutLatex(paper.title),
  abstract: paper.abstract && withoutLatex(paper.abstract),
});

type SummaryTeaser = { headline: string; problem: string; generated_at: string };

/** Replaces the Vietnamese teasers; a paper that is not translated yet has none. */
async function teasersIn(locale: Locale, teasers: Map<string, SummaryTeaser>): Promise<Map<string, Omit<SummaryTeaser, "generated_at">>> {
  if (locale === "vi") return teasers;
  return getTranslations("paper", [...teasers].map(([id, { generated_at }]) => ({ id, generated_at })));
}

/** Papers of the latest weeks, newest week first, in the list's own order. */
export async function getPapers(locale: Locale): Promise<{ papers: PaperListItem[]; failed: boolean }> {
  if (!hasSupabaseServerEnv()) return { papers: [], failed: true };

  const { data, error } = await createSupabaseServerClient()
    .from("papers")
    .select(`${PAPER_COLUMNS}, paper_summaries(headline, problem, generated_at)`)
    .order("week_start", { ascending: false })
    .order("rank", { ascending: true })
    .limit(WEEKS_SHOWN * PAPERS_PER_WEEK);

  if (error) {
    console.error("Could not load papers:", error.message);
    return { papers: [], failed: true };
  }

  const rows = (data ?? []) as unknown as Array<Paper & { paper_summaries: SummaryTeaser | null }>;
  const teasers = await teasersIn(
    locale,
    new Map(rows.flatMap((row) => (row.paper_summaries ? [[row.id, row.paper_summaries]] : []))),
  );
  const papers = rows.map(({ paper_summaries: _saved, ...paper }) => {
    const summary = teasers.get(paper.id);
    return {
      ...readable(paper),
      abstract: paper.abstract ? compactText(withoutLatex(paper.abstract), LIST_ABSTRACT_CHARS) : null,
      headline: summary?.headline ?? null,
      problem: summary?.problem ?? null,
    };
  });
  return { papers, failed: false };
}

// Cached per request: the page and its metadata both need it.
export const getPaper = cache(async (id: string | null): Promise<Paper | null> => {
  if (!id || !hasSupabaseServerEnv()) return null;

  const { data, error } = await createSupabaseServerClient()
    .from("papers")
    .select(PAPER_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data ? readable(data as Paper) : null;
});

/** Papers with a finished Vietnamese guide: the ones worth finding in a search engine. */
export async function getSummarizedPapers() {
  if (!hasSupabaseServerEnv()) return [];
  const { data, error } = await createSupabaseServerClient()
    .from("papers")
    .select("id, title, paper_summaries!inner(generated_at)")
    .order("week_start", { ascending: false })
    .order("rank")
    .limit(1000);
  if (error) throw error;

  const papers = (data ?? []).map((row) => {
    const { paper_summaries: summary, ...paper } = row as unknown as Pick<Paper, "id" | "title"> & {
      paper_summaries: { generated_at: string };
    };
    return { ...paper, title: withoutLatex(paper.title), generated_at: summary.generated_at };
  });
  const translations = await getTranslations("paper", papers);
  return papers.map((paper) => ({ ...paper, hasEnglish: translations.has(paper.id) }));
}

/** The paper after this one in the same week's list. */
export async function getNextPaper(id: string, locale: Locale): Promise<NextPaper | null> {
  const paper = await getPaper(id);
  if (!paper) return null;

  const { data, error } = await createSupabaseServerClient()
    .from("papers")
    .select("id, title, rank, paper_summaries(headline, problem, generated_at)")
    .eq("week_start", paper.week_start)
    .gt("rank", paper.rank)
    .order("rank")
    .limit(1)
    .maybeSingle();
  // The paper itself can still be read without a suggestion below it.
  if (error) console.error("Could not load the next paper:", error.message);
  if (!data) return null;

  const { paper_summaries: summary, ...next } = data as unknown as Omit<NextPaper, "headline"> & {
    paper_summaries: SummaryTeaser | null;
  };
  const teasers = await teasersIn(locale, new Map(summary ? [[next.id, summary]] : []));
  return { ...next, title: withoutLatex(next.title), headline: teasers.get(next.id)?.headline ?? null };
}
