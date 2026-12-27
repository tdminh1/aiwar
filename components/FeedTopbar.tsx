"use client";

import { LogIn, LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useState } from "react";
import { clearReadChanges } from "@/components/read-state";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

// An article or paper opened over a list keeps that list's tab selected.
const SECTIONS = [
  { name: "Articles", href: "/feed", prefixes: ["/feed", "/articles"] },
  { name: "Papers", href: "/papers", prefixes: ["/papers"] },
];

const isCurrent = (pathname: string, section: (typeof SECTIONS)[number]) =>
  section.prefixes.some((prefix) => pathname.startsWith(prefix));

/** `email` is null for a guest on a public page. */
export function FeedTopbar({ email, children }: { email: string | null; children?: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");

  async function signOut() {
    setIsSigningOut(true);
    setSignOutError("");

    try {
      const { error } = await createSupabaseBrowserClient().auth.signOut();
      if (error) throw error;
      clearReadChanges();
      router.replace("/");
      router.refresh();
    } catch {
      setSignOutError("Could not sign out. Please try again.");
      setIsSigningOut(false);
    }
  }

  return (
    <header className="feed-topbar">
      <Link href={email === null ? "/" : "/feed"}><img src="/assets/aiwar-logo-mark.png" alt="AI War" /></Link>
      <nav className="topbar-tabs" aria-label="Sections">
        {SECTIONS.map((section) => (
          <Link key={section.href} href={section.href} aria-current={isCurrent(pathname, section) ? "page" : undefined}>
            {section.name}
          </Link>
        ))}
      </nav>
      {children}
      <div>
        {email === null ? (
          <Link className="btn" href={`/login?next=${encodeURIComponent(pathname)}`}>
            <LogIn size={13} /> Sign in
          </Link>
        ) : (
          <>
            <small>{signOutError || email}</small>
            <button onClick={signOut} disabled={isSigningOut} aria-label="Sign out">
              <LogOut size={13} /> <span>{isSigningOut ? "Signing out" : "Sign out"}</span>
            </button>
          </>
        )}
      </div>
    </header>
  );
}
