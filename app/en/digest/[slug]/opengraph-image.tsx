import { digestImage } from "@/components/og/DigestImage";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  return digestImage((await params).slug, "en");
}
