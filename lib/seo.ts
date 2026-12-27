import { type Locale, localePath } from "@/lib/i18n";

export const SITE_NAME = "AI War";
export const SITE_TAGLINE = "Tin AI và paper mới, tóm tắt bằng tiếng Việt";
export const SITE_DESCRIPTION =
  "Theo dõi tin AI từ OpenAI, Anthropic, Google DeepMind và 10 paper AI nổi bật mỗi tuần, tóm tắt dễ hiểu bằng tiếng Việt, kèm link bài gốc.";
export const SITE_DESCRIPTION_EN =
  "Follow AI news from OpenAI, Anthropic, and Google DeepMind, plus ten top AI papers a week, in clear summaries with links to the originals.";
export const DEFAULT_OG_IMAGE = "/opengraph-image";

export function getSiteUrl() {
  const configuredUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.BASE_URL ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "");

  return (configuredUrl || "http://localhost:3000").replace(/\/$/, "");
}

export function absoluteUrl(path = "/") {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${getSiteUrl()}${normalizedPath}`;
}

/**
 * Canonical address of a public page, and its versions for search engines.
 * `path` is the Vietnamese one; `hasEnglish` is false until its text is translated.
 */
export function pageAlternates(path: string, locale: Locale, hasEnglish = true) {
  return {
    canonical: localePath(path, locale),
    ...(hasEnglish
      ? { languages: { vi: absoluteUrl(path), en: absoluteUrl(localePath(path, "en")), "x-default": absoluteUrl(path) } }
      : {}),
  };
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function compactText(value: string | null | undefined, maxLength = 155) {
  const text = (value || "")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength - 1).replace(/\s+\S*$/, "")}…`;
}

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url: absoluteUrl("/"),
    logo: absoluteUrl("/icon.png"),
  };
}

export function breadcrumbJsonLd(items: Array<{ name: string; path: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}
