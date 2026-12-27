"use client";

import { createContext, type ReactNode, useContext, useEffect } from "react";
import { type Locale, translator } from "@/lib/i18n";

const LocaleContext = createContext<Locale>("vi");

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
