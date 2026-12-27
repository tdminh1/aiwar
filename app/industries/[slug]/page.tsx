import type { Metadata } from "next";
import { IndustryView, industryMetadata } from "@/components/IndustryView";

type IndustryPageProps = { params: Promise<{ slug: string }> };

export const revalidate = 300;

// Pages are rendered on their first visit, then kept and refreshed.
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: IndustryPageProps): Promise<Metadata> {
  return industryMetadata((await params).slug, "vi");
}

export default async function IndustryPage({ params }: IndustryPageProps) {
  return <IndustryView slug={(await params).slug} locale="vi" />;
}
