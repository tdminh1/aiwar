import { paperImage } from "@/components/og/PaperImage";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  return paperImage((await params).slug, "vi");
}
