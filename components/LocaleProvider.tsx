"use client";

import { createContext, type ReactNode, useContext, useEffect } from "react";
import { type Locale, LOCALE_COOKIE, translator } from "@/lib/i18n";

const LocaleContext = createContext<Locale>("vi");

const ONE_YEAR = 60 * 60 * 24 * 365;

/** Remembers the language for the pages whose address does not name one. */
export function saveLocale(locale: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
}

/** Keeps a first-time visitor to an /en page in English when they go on to sign in. */
export function RememberEnglish() {
  useEffect(() => {
    if (!document.cookie.split("; ").some((cookie) => cookie.startsWith(`${LOCALE_COOKIE}=`))) saveLocale("en");
  }, []);
  return null;
}

/** Tells the client components inside it which language to use. */
export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  useEffect(() => {
    // The root layout is shared by cached pages, so it cannot know the language.
    document.documentElement.lang = locale;
  }, [locale]);

  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const locale = useContext(LocaleContext);
  return { locale, t: translator(locale) };
}
