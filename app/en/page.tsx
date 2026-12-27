import type { Metadata } from "next";
import { HomePage } from "@/components/HomePage";
import { pageAlternates, SITE_DESCRIPTION_EN as description, SITE_NAME } from "@/lib/seo";

export const revalidate = 300;

const title = "AI War: AI news and new papers, summarized";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: pageAlternates("/", "en"),
  openGraph: { type: "website", url: "/en", siteName: SITE_NAME, locale: "en_US", title, description },
  twitter: { card: "summary_large_image", title, description },
};

export default function EnglishHome() {
  return <HomePage locale="en" />;
}
