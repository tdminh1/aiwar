import { type PapersSearchParams, PapersView, papersMetadata } from "@/components/PapersView";

export const dynamic = "force-dynamic";

type PapersPageProps = { searchParams: PapersSearchParams };

export const generateMetadata = ({ searchParams }: PapersPageProps) => papersMetadata("en", searchParams);

export default function PapersPage({ searchParams }: PapersPageProps) {
  return <PapersView locale="en" searchParams={searchParams} />;
}
