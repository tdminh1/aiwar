import "server-only";

import { cookies } from "next/headers";

import { LOCALE_COOKIE, toLocale } from "@/lib/i18n";

/**
 * The reader's language. Makes a page render per request, so the cached public
 * pages have an English copy in app/en instead (see next.config.ts).
 */
export async function getLocale() {
  return toLocale((await cookies()).get(LOCALE_COOKIE)?.value);
}
