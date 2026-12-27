"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { useLocale } from "@/components/LocaleProvider";
import { type Locale, LOCALE_COOKIE } from "@/lib/i18n";

const OPTIONS: Array<{ locale: Locale; label: string; name: string }> = [
  { locale: "vi", label: "VI", name: "Tiếng Việt" },
  { locale: "en", label: "EN", name: "English" },
];
const ONE_YEAR = 60 * 60 * 24 * 365;

function saveLocale(locale: Locale) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
}

export function LanguageSwitch() {
  const router = useRouter();
  const { locale, t } = useLocale();
  const [isPending, startTransition] = useTransition();

  function choose(next: Locale) {
    if (next === locale) return;
    saveLocale(next);
    // Renders the page again in place, keeping filters, scroll position, and an open article.
    startTransition(() => router.refresh());
  }

  return (
    <div className="lang-switch" role="group" aria-label={t("Ngôn ngữ", "Language")} aria-busy={isPending}>
      {OPTIONS.map((option) => (
        <button
          key={option.locale}
          type="button"
          lang={option.locale}
          title={option.name}
          aria-label={option.name}
          aria-pressed={option.locale === locale}
          onClick={() => choose(option.locale)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
