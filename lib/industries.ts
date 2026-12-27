import type { Locale } from "@/lib/i18n";

// Industries and kinds of AI use on /industries. Shared by server and client code.

type Names = Record<Locale, string>;

export type Industry = {
  /** Address of its page, the same in both languages. */
  slug: string;
  name: Names;
  /** Its list on case-studies.ai (/topics/<topic>/), when there is one. */
  topic?: string;
};

export const INDUSTRIES = [
  { slug: "retail", name: { vi: "Bán lẻ và nhà hàng", en: "Retail and restaurants" }, topic: "retail-and-restaurants" },
  { slug: "logistics", name: { vi: "Vận tải và logistics", en: "Transport and logistics" }, topic: "transport-and-logistics" },
  { slug: "finance", name: { vi: "Ngân hàng và tài chính", en: "Banking and finance" }, topic: "banking-and-financial-services" },
  { slug: "insurance", name: { vi: "Bảo hiểm", en: "Insurance" }, topic: "insurance" },
  { slug: "healthcare", name: { vi: "Y tế và dược phẩm", en: "Healthcare and pharma" }, topic: "healthcare-and-pharma" },
  { slug: "manufacturing", name: { vi: "Sản xuất và ô tô", en: "Manufacturing and automotive" }, topic: "manufacturing-and-mining" },
  { slug: "travel", name: { vi: "Du lịch và khách sạn", en: "Travel and hospitality" } },
  { slug: "education", name: { vi: "Giáo dục và nghiên cứu", en: "Education and research" }, topic: "education-and-research" },
  { slug: "media", name: { vi: "Truyền thông và giải trí", en: "Media and entertainment" }, topic: "media-and-entertainment" },
  { slug: "technology", name: { vi: "Công nghệ và viễn thông", en: "Technology and telecoms" }, topic: "technology-and-telecoms" },
  { slug: "real-estate", name: { vi: "Bất động sản và xây dựng", en: "Real estate and construction" }, topic: "real-estate-and-construction" },
  { slug: "energy", name: { vi: "Năng lượng", en: "Energy and utilities" }, topic: "energy-and-utilities" },
  { slug: "agriculture", name: { vi: "Nông nghiệp", en: "Agriculture" }, topic: "agriculture" },
  { slug: "government", name: { vi: "Khu vực công", en: "Government" }, topic: "government" },
  { slug: "professional-services", name: { vi: "Dịch vụ chuyên môn", en: "Professional services" }, topic: "professional-services" },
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
};

export const findIndustry = (slug: string): Industry | undefined => INDUSTRIES.find((industry) => industry.slug === slug);
