import { IndustriesView, industriesMetadata } from "@/components/IndustriesView";

export const revalidate = 300;

export function generateMetadata() {
  return industriesMetadata("vi");
}

export default function IndustriesPage() {
  return <IndustriesView locale="vi" />;
}
