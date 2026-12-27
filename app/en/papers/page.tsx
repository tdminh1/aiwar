import { PapersView, papersMetadata } from "@/components/PapersView";

export const dynamic = "force-dynamic";

export const metadata = papersMetadata("en");

export default function PapersPage() {
  return <PapersView locale="en" />;
}
