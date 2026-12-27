import type { ReactNode } from "react";
import { LocaleProvider } from "@/components/LocaleProvider";
import { getLocale } from "@/lib/locale";

// `modal` holds an article opened from the feed (app/feed/@modal), so the feed
// stays mounted, with its filters and scroll position, underneath it.
export default async function FeedLayout({ children, modal }: { children: ReactNode; modal: ReactNode }) {
  return (
    <LocaleProvider locale={await getLocale()}>
      {children}
      {modal}
    </LocaleProvider>
  );
}
