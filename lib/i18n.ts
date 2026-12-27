// Language choice shared by server and client code. Both texts are written side
// by side where they are used: t("Đăng nhập", "Sign in").

export type Locale = "vi" | "en";

/** Also read by the redirect and rewrite in next.config.ts. */
export const LOCALE_COOKIE = "locale";

/** Vietnamese unless the reader chose English; search engines never choose. */
export function toLocale(value: string | null | undefined): Locale {
  return value === "en" ? "en" : "vi";
}

// Public pages have an address per language: /digest and /en/digest. Pages behind
// the login keep one address and follow the cookie.
const PUBLIC_PAGES = /^\/(?:$|(?:digest|papers|industries)(?:\/|$))/;

/** Address of a public page in a language: "/digest" becomes "/en/digest". */
export function localePath(path: string, locale: Locale) {
  if (locale === "vi") return path;
  return path === "/" ? "/en" : `/en${path}`;
}

/** The current public page in another language, or null when its address does not name one. */
export function samePageIn(pathname: string, locale: Locale) {
  const path = pathname.replace(/^\/en(?=\/|$)/, "") || "/";
  return PUBLIC_PAGES.test(path) ? localePath(path, locale) : null;
}

export type Translate = <T>(vi: T, en: T) => T;

const TRANSLATORS: Record<Locale, Translate> = {
  vi: (vi) => vi,
  en: (_vi, en) => en,
};

export const translator = (locale: Locale) => TRANSLATORS[locale];

/** "27/12/2026" or "Dec 27, 2026"; without the year "27/12" or "Dec 27". */
export function formatDate(
  value: string | Date,
  locale: Locale,
  { year = true, timeZone }: { year?: boolean; timeZone?: string } = {},
) {
  return new Intl.DateTimeFormat(locale === "en" ? "en-US" : "vi-VN", {
    day: "numeric",
    month: locale === "en" ? "short" : "numeric",
    ...(year ? { year: "numeric" } : {}),
    timeZone,
  }).format(new Date(value));
}
