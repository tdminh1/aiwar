import { industriesImage } from "@/components/og/IndustryImage";

export const size = { width: 1200, height: 630 };
export const contentType = "image/jpeg";
export const revalidate = 3600;

export default function Image() {
  return industriesImage("vi");
}
