import { industryImage } from "@/components/og/IndustryImage";

export const size = { width: 1200, height: 630 };
export const contentType = "image/jpeg";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  return industryImage((await params).slug, "en");
}
