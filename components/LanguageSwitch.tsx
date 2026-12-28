"use client";

import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { saveLocale, useLocale } from "@/components/LocaleProvider";
import { type Locale, samePageIn } from "@/lib/i18n";

const OPTIONS: Array<{ locale: Locale; label: string; name: string }> = [
  { locale: "vi", label: "VI", name: "Tiếng Việt" },
  { locale: "en", label: "EN", name: "English" },
];

export function LanguageSwitch() {
  const router = useRouter();
  const pathname = usePathname();
  const { locale, t } = useLocale();
  const [isPending, startTransition] = useTransition();

  function choose(next: Locale) {
    // A shared link can open in another language than the saved one, so save even the current one.
    saveLocale(next);
    const address = samePageIn(pathname, next);
    startTransition(() => {
      if (address && next !== locale) router.replace(address + window.location.search, { scroll: false });
      // Renders the page again in place, keeping filters, scroll position, and an open article.
      // It also drops links preloaded in the other language, such as /login.
      router.refresh();
    });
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
