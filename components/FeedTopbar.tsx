"use client";

import { LogIn, LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useState } from "react";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { useLocale } from "@/components/LocaleProvider";
import { clearReadChanges } from "@/components/read-state";
import { type Locale, localePath } from "@/lib/i18n";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type Section = { name: Record<Locale, string>; href: string; prefixes: string[] };

// Named as in the landing page's menu. An article or paper opened over a list keeps that list's tab selected.
const publicSections = (locale: Locale): Section[] => [
  { name: { vi: "Paper AI", en: "AI papers" }, href: localePath("/papers", locale), prefixes: ["/papers", "/en/papers"] },
  { name: { vi: "Bản tin tuần", en: "Weekly digest" }, href: localePath("/digest", locale), prefixes: ["/digest", "/en/digest"] },
  { name: { vi: "AI theo ngành", en: "By industry" }, href: localePath("/industries", locale), prefixes: ["/industries", "/en/industries"] },
];

const memberSections = (locale: Locale): Section[] => [
  { name: { vi: "Bài viết", en: "Articles" }, href: "/feed", prefixes: ["/feed", "/articles"] },
  ...publicSections(locale),
];

// Only pages a guest can open.
const guestSections = (locale: Locale): Section[] => [
  { name: { vi: "Trang chủ", en: "Home" }, href: localePath("/", locale), prefixes: [] },
  ...publicSections(locale),
];

const isCurrent = (pathname: string, section: Section) => section.prefixes.some((prefix) => pathname.startsWith(prefix));

type FeedTopbarProps = {
  /** Null for a guest on a public page; undefined while that is still being checked. */
  email: string | null | undefined;
  children?: ReactNode;
};

export function FeedTopbar({ email, children }: FeedTopbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { locale, t } = useLocale();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutFailed, setSignOutFailed] = useState(false);

  async function signOut() {
    setIsSigningOut(true);
    setSignOutFailed(false);

    try {
      const { error } = await createSupabaseBrowserClient().auth.signOut();
      if (error) throw error;
      clearReadChanges();
      router.replace(localePath("/", locale));
      router.refresh();
    } catch {
      setSignOutFailed(true);
      setIsSigningOut(false);
    }
  }

  const isGuest = !email;
  const sections = isGuest ? guestSections(locale) : memberSections(locale);

  return (
    <header className={`feed-topbar ${isGuest ? "is-guest" : ""}`}>
      <Link href={isGuest ? localePath("/", locale) : "/feed"}><img src="/assets/aiwar-logo-mark.png" alt={isGuest ? t("AI War, trang chủ", "AI War, home") : "AI War"} /></Link>
      <nav className="topbar-tabs" aria-label={t("Chuyên mục", "Sections")}>
        {sections.map((section) => (
          <Link key={section.href} href={section.href} aria-current={isCurrent(pathname, section) ? "page" : undefined}>
            {section.name[locale]}
          </Link>
        ))}
      </nav>
      {children}
      <div>
        <LanguageSwitch />
        {isGuest ? (
          <Link className="btn" style={email === undefined ? { visibility: "hidden" } : undefined} href={`/login?next=${encodeURIComponent(pathname)}`}>
            <LogIn size={13} /> {t("Đăng nhập", "Sign in")}
          </Link>
        ) : (
          <>
            <small>{signOutFailed ? t("Chưa đăng xuất được. Hãy thử lại.", "Could not sign out. Please try again.") : email}</small>
            <button onClick={signOut} disabled={isSigningOut} aria-label={t("Đăng xuất", "Sign out")}>
              <LogOut size={13} /> <span>{isSigningOut ? t("Đang đăng xuất", "Signing out") : t("Đăng xuất", "Sign out")}</span>
            </button>
          </>
        )}
      </div>
    </header>
  );
}
