import { PaperSheetView } from "@/components/PaperView";

export default async function PaperSheetPage({ params }: { params: Promise<{ slug: string }> }) {
  return <PaperSheetView slug={(await params).slug} locale="en" />;
}
