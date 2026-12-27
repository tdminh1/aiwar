import type { Metadata } from "next";
import { HomePage } from "@/components/HomePage";
import { LocaleProvider } from "@/components/LocaleProvider";
import { pageAlternates } from "@/lib/seo";

// Served from cache and refreshed, so new posts, papers, and digests appear.
export const revalidate = 300;

// Title, description, and share text are the site's defaults, in app/layout.tsx.
export const metadata: Metadata = {
  alternates: pageAlternates("/", "vi"),
};

export default function Home() {
  return (
    <LocaleProvider locale="vi">
      <HomePage locale="vi" />
    </LocaleProvider>
  );
}
