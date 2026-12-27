import { DigestListView, digestListMetadata } from "@/components/DigestListView";

export const revalidate = 300;

export const metadata = digestListMetadata("en");

export default function DigestListPage() {
  return <DigestListView locale="en" />;
}
