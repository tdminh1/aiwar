import "server-only";

import { load } from "cheerio";

import { CASE_SOURCES, INDUSTRIES, type CaseSource, type IndustrySlug } from "@/lib/industries";
import { slugify } from "@/lib/seo";

// Reads the two lists that /industries is based on, used with permission. Their
// texts are summarized in our own words, with credit and a link to each case.

const TOPIC_URL = "https://case-studies.ai/topics";
const USER_AGENT = "AIWarBot/0.1 (+https://github.com/tdminh1/aiwar)";
const FETCH_TIMEOUT_MS = 10_000;
const MAX_CASE_CHARS = 14_000;

/** A case found in a list, not summarized yet. */
export type ListedCase = {
  source: CaseSource;
  source_key: string;
  url: string;
  industry: IndustrySlug;
  position: number;
  company: string;
  source_title: string | null;
  source_text: string | null;
};

const clean = (text: string) => text.replace(/\s+/g, " ").trim();

async function fetchPage(url: string) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    headers: { accept: "text/html", "user-agent": USER_AGENT },
  });
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  return response.text();
}

type ListItem = { position?: unknown; name?: unknown; url?: unknown };

/** The cases of an industry page on case-studies.ai, from its structured data. */
export function parseTopic(html: string, industry: IndustrySlug): ListedCase[] {
  const $ = load(html);
  const items = $('script[type="application/ld+json"]')
    .toArray()
    .flatMap((script) => {
      const data = JSON.parse($(script).text()) as { "@graph"?: Array<{ mainEntity?: { itemListElement?: ListItem[] } }> };
      return (data["@graph"] ?? []).flatMap((node) => node.mainEntity?.itemListElement ?? []);
    });

  return items.flatMap(({ position, name, url }) => {
    if (typeof url !== "string" || !url.startsWith("https://case-studies.ai/case-studies/") || typeof name !== "string") return [];
    return {
      source: "case-studies-ai" as const,
      source_key: url,
      url,
      industry,
      position: Number(position) || 0,
      // The list only has titles; the case's page names the company.
      company: "",
      source_title: clean(name),
      source_text: null,
    };
  });
}

export async function fetchTopic(topic: string, industry: IndustrySlug) {
  const cases = parseTopic(await fetchPage(`${TOPIC_URL}/${topic}/`), industry);
  // An empty list means the page changed; fail instead of reporting success.
  if (!cases.length) throw new Error(`No case studies found for ${topic}; the page may have changed.`);
  return cases;
}

/** The parts of a case study's page worth summarizing. */
export function parseCaseStudy(html: string) {
  const $ = load(html);
  const company = clean($('.hero-line a[href^="/companies/"]').first().text());
  const publishedAt = $('meta[property="article:published_time"]').attr("content") ?? null;

  const study = $("#case-study");
  study.find("script,style,svg,button,nav,dialog,sup").remove();
  const text = study
    .find("h2,h3,p,li,tr,blockquote")
    .toArray()
    // Skip wrappers whose inner blocks are visited on their own.
    .filter((element) => !$(element).find("p,li").length)
    .map((element) =>
      element.tagName === "tr"
        ? $(element).children().toArray().map((cell) => clean($(cell).text())).join(" | ")
        : clean($(element).text()),
    )
    .filter(Boolean)
    .join("\n");

  if (!company || text.length < 600) throw new Error("The case study could not be read; the page may have changed.");
  return { company, publishedAt, text: text.slice(0, MAX_CASE_CHARS) };
}

export const fetchCaseStudy = async (url: string) => parseCaseStudy(await fetchPage(url));

const GOOGLE_SECTIONS: Record<string, IndustrySlug> = {
  "Business & Professional Services": "professional-services",
  "Financial Services": "finance",
  "Healthcare & Life Sciences": "healthcare",
  "Hospitality & Travel": "travel",
  "Manufacturing, Industrial & Electronics": "manufacturing",
  "Media, Marketing & Gaming": "media",
  "Public Sector & Nonprofits": "government",
  Retail: "retail",
  Technology: "technology",
  Telecommunications: "technology",
};
const MIXED_SECTION = "Automotive & Logistics";
const ABOUT_LOGISTICS = /logistic|supply chain|shipment|shipping|warehous|fulfillment|last-mile|telematics|transport|distribution network|DeliveryDefense/i;
// A figure in the text usually means a reported result.
const HAS_RESULT = /\d%|\d ?x\b|\b\d[\d,.]*\+? (?:hours|minutes|days|weeks|seconds|million|billion)\b/i;
const MIN_ENTRY_CHARS = 150;

/** Opens the list at the company's entry in browsers that support it. */
const entryUrl = (company: string) =>
  `${CASE_SOURCES["google-cloud"].url}#:~:text=${encodeURIComponent(company).replace(/-/g, "%2D")}`;

/** Google Cloud's list: one long page with a picture caption per industry. Entries that report a result come first. */
export function parseGoogleList(html: string): ListedCase[] {
  const $ = load(html);
  const found: Array<Omit<ListedCase, "position"> & { source_text: string }> = [];
  let section = "";

  $("figure, li").each((_, element) => {
    if (element.tagName === "figure") {
      const caption = clean($(element).parent().text());
      if (caption in GOOGLE_SECTIONS || caption === MIXED_SECTION) section = caption;
      return;
    }
    const company = clean($(element).find("strong").first().text()).replace(/^\*|[,:]$/g, "");
    const text = clean($(element).text()).replace(/^\*/, "");
    if (!section || !company || text.length < MIN_ENTRY_CHARS) return;

    const industry = section === MIXED_SECTION ? (ABOUT_LOGISTICS.test(text) ? "logistics" : "manufacturing") : GOOGLE_SECTIONS[section];
    const key = `google-cloud:${industry}:${slugify(company)}`;
    // One entry per company and industry keeps the page varied.
    if (found.some((entry) => entry.source_key === key)) return;
    found.push({ source: "google-cloud", source_key: key, url: entryUrl(company), industry, company, source_title: null, source_text: text });
  });

  return INDUSTRIES.flatMap(({ slug }) => {
    const entries = found.filter((entry) => entry.industry === slug);
    return [...entries.filter((entry) => HAS_RESULT.test(entry.source_text)), ...entries.filter((entry) => !HAS_RESULT.test(entry.source_text))].map(
      (entry, index) => ({ ...entry, position: index + 1 }),
    );
  });
}

export async function fetchGoogleList() {
  const cases = parseGoogleList(await fetchPage(CASE_SOURCES["google-cloud"].url));
  if (!cases.length) throw new Error("No cases found in Google Cloud's list; the page may have changed.");
  return cases;
}
