"use client";

import { useEffect, useState } from "react";
import { FeedTopbar } from "@/components/FeedTopbar";
import { useLocale } from "@/components/LocaleProvider";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

/** The menu for pages cached for everyone, which only learn in the browser who is signed in. */
export function PublicTopbar() {
  const { t } = useLocale();
  // Null for a guest, undefined until checked.
  const [user, setUser] = useState<{ email?: string } | null>();

  useEffect(() => {
    let isCurrent = true;
    // Only decides which menu to show; the pages behind the login check the session themselves.
    async function check() {
      try {
        const { data } = await createSupabaseBrowserClient().auth.getSession();
        if (isCurrent) setUser(data.session?.user ?? null);
      } catch {
        if (isCurrent) setUser(null);
      }
    }
    void check();
    return () => {
      isCurrent = false;
    };
  }, []);

  return <FeedTopbar email={user ? user.email || t("Thành viên", "Member") : user} />;
}
