"use client";

import { LogIn, LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useState } from "react";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { useLocale } from "@/components/LocaleProvider";
import { clearReadChanges } from "@/components/read-state";
import { localePath } from "@/lib/i18n";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

// An article or paper opened over a list keeps that list's tab selected.
const SECTIONS = [
  { name: { vi: "Bài viết", en: "Articles" }, href: "/feed", prefixes: ["/feed", "/articles"] },
  { name: { vi: "Paper", en: "Papers" }, href: "/papers", prefixes: ["/papers", "/en/papers"] },
];

const isCurrent = (pathname: string, section: (typeof SECTIONS)[number]) =>
  section.prefixes.some((prefix) => pathname.startsWith(prefix));

/** `email` is null for a guest on a public page. */
export function FeedTopbar({ email, children }: { email: string | null; children?: ReactNode }) {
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

  return (
    <header className="feed-topbar">
      <Link href={email === null ? localePath("/", locale) : "/feed"}><img src="/assets/aiwar-logo-mark.png" alt="AI War" /></Link>
      <nav className="topbar-tabs" aria-label={t("Chuyên mục", "Sections")}>
        {SECTIONS.map((section) => (
          <Link key={section.href} href={section.href === "/papers" ? localePath(section.href, locale) : section.href} aria-current={isCurrent(pathname, section) ? "page" : undefined}>
            {section.name[locale]}
          </Link>
        ))}
      </nav>
      {children}
      <div>
        <LanguageSwitch />
        {email === null ? (
          <Link className="btn" href={`/login?next=${encodeURIComponent(pathname)}`}>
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
