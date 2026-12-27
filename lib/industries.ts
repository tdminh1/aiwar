import type { Locale } from "@/lib/i18n";

// Industries and kinds of AI use on /industries. Shared by server and client code.

type Names = Record<Locale, string>;

export type Industry = {
  /** Address of its page, the same in both languages. */
  slug: string;
  name: Names;
  /** Fits under its building on /industries. */
  short: Names;
  /** Its list on case-studies.ai (/topics/<topic>/), when there is one. */
  topic?: string;
};

export const INDUSTRIES = [
  { slug: "retail", name: { vi: "Bán lẻ và nhà hàng", en: "Retail and restaurants" }, short: { vi: "Bán lẻ", en: "Retail" }, topic: "retail-and-restaurants" },
  { slug: "logistics", name: { vi: "Vận tải và logistics", en: "Transport and logistics" }, short: { vi: "Logistics", en: "Logistics" }, topic: "transport-and-logistics" },
  { slug: "finance", name: { vi: "Ngân hàng và tài chính", en: "Banking and finance" }, short: { vi: "Tài chính", en: "Finance" }, topic: "banking-and-financial-services" },
  { slug: "insurance", name: { vi: "Bảo hiểm", en: "Insurance" }, short: { vi: "Bảo hiểm", en: "Insurance" }, topic: "insurance" },
  { slug: "healthcare", name: { vi: "Y tế và dược phẩm", en: "Healthcare and pharma" }, short: { vi: "Y tế", en: "Healthcare" }, topic: "healthcare-and-pharma" },
  { slug: "manufacturing", name: { vi: "Sản xuất và ô tô", en: "Manufacturing and automotive" }, short: { vi: "Sản xuất", en: "Manufacturing" }, topic: "manufacturing-and-mining" },
  { slug: "travel", name: { vi: "Du lịch và khách sạn", en: "Travel and hospitality" }, short: { vi: "Du lịch", en: "Travel" } },
  { slug: "education", name: { vi: "Giáo dục và nghiên cứu", en: "Education and research" }, short: { vi: "Giáo dục", en: "Education" }, topic: "education-and-research" },
  { slug: "media", name: { vi: "Truyền thông và giải trí", en: "Media and entertainment" }, short: { vi: "Truyền thông", en: "Media" }, topic: "media-and-entertainment" },
  { slug: "technology", name: { vi: "Công nghệ và viễn thông", en: "Technology and telecoms" }, short: { vi: "Công nghệ", en: "Technology" }, topic: "technology-and-telecoms" },
  { slug: "real-estate", name: { vi: "Bất động sản và xây dựng", en: "Real estate and construction" }, short: { vi: "Bất động sản", en: "Real estate" }, topic: "real-estate-and-construction" },
  { slug: "energy", name: { vi: "Năng lượng", en: "Energy and utilities" }, short: { vi: "Năng lượng", en: "Energy" }, topic: "energy-and-utilities" },
  { slug: "agriculture", name: { vi: "Nông nghiệp", en: "Agriculture" }, short: { vi: "Nông nghiệp", en: "Agriculture" }, topic: "agriculture" },
  { slug: "government", name: { vi: "Khu vực công", en: "Government" }, short: { vi: "Khu vực công", en: "Government" }, topic: "government" },
  { slug: "professional-services", name: { vi: "Dịch vụ chuyên môn", en: "Professional services" }, short: { vi: "Dịch vụ", en: "Services" }, topic: "professional-services" },
] as const satisfies readonly Industry[];

export type IndustrySlug = (typeof INDUSTRIES)[number]["slug"];

/** What the AI is used for, in the order the filters are shown. */
export const PURPOSES = {
  customers: { vi: "Chăm sóc khách hàng", en: "Customer service" },
  marketing: { vi: "Bán hàng và marketing", en: "Sales and marketing" },
  planning: { vi: "Dự báo và lập kế hoạch", en: "Forecasting and planning" },
  delivery: { vi: "Kho vận và giao hàng", en: "Warehousing and delivery" },
  operations: { vi: "Vận hành và tự động hóa", en: "Operations and automation" },
  knowledge: { vi: "Tài liệu và tri thức nội bộ", en: "Documents and knowledge" },
  risk: { vi: "Rủi ro và an toàn", en: "Risk and safety" },
  research: { vi: "Nghiên cứu và sản phẩm mới", en: "Research and new products" },
  software: { vi: "Phần mềm và dữ liệu", en: "Software and data" },
} satisfies Record<string, Names>;

export type Purpose = keyof typeof PURPOSES;

/** How solid the reported result is. */
export const RESULT_BASES = ["measured", "pilot", "estimate", "projection", "none"] as const;
export type ResultBasis = (typeof RESULT_BASES)[number];

export const REPORTERS = ["company", "vendor", "independent", "unclear"] as const;
export type Reporter = (typeof REPORTERS)[number];

export type CaseSource = "case-studies-ai" | "google-cloud";

export const CASE_SOURCES: Record<CaseSource, { name: string; url: string }> = {
  "case-studies-ai": { name: "Enterprise AI Case Studies", url: "https://case-studies.ai/" },
  "google-cloud": {
    name: "Google Cloud",
    url: "https://cloud.google.com/transform/101-real-world-generative-ai-use-cases-from-industry-leaders",
  },
};

export type CaseText = {
  title: string;
  /** Empty when the source does not say. */
  problem: string;
  solution: string;
  result: string;
};

/** A case as shown on its industry's page, in one language. */
export type IndustryCase = CaseText & {
  id: string;
  source: CaseSource;
  url: string;
  company: string;
  purpose: Purpose;
  resultBasis: ResultBasis;
  reportedBy: Reporter;
  /** When the source published it, if it says. */
  publishedAt: string | null;
};

export const findIndustry = (slug: string): Industry | undefined => INDUSTRIES.find((industry) => industry.slug === slug);

/** The uses found among some cases, in the order of PURPOSES. */
export const countPurposes = (cases: { purpose: Purpose }[]) =>
  (Object.keys(PURPOSES) as Purpose[])
    .map((id) => ({ id, count: cases.filter((item) => item.purpose === id).length }))
    .filter(({ count }) => count);

export const isPurpose = (value: string): value is Purpose => Object.hasOwn(PURPOSES, value);

/** For use inside a sentence: "Bán lẻ và nhà hàng" becomes "bán lẻ và nhà hàng". */
export const inSentence = (name: string) => name[0].toLowerCase() + name.slice(1);
