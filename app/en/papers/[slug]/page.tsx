import type { Metadata } from "next";
import { PaperView, paperMetadata } from "@/components/PaperView";

type PaperPageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PaperPageProps): Promise<Metadata> {
  return paperMetadata({ slug: (await params).slug, locale: "en" });
}

export default async function PaperPage({ params }: PaperPageProps) {
  return <PaperView slug={(await params).slug} locale="en" />;
}
