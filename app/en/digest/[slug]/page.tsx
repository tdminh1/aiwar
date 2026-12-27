import type { Metadata } from "next";
import { DigestView, digestMetadata } from "@/components/DigestView";

type DigestPageProps = { params: Promise<{ slug: string }> };

export const revalidate = 300;

// Pages are rendered on their first visit, then kept and refreshed.
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: DigestPageProps): Promise<Metadata> {
  return digestMetadata((await params).slug, "en");
}

export default async function DigestPage({ params }: DigestPageProps) {
  return <DigestView slug={(await params).slug} locale="en" />;
}
