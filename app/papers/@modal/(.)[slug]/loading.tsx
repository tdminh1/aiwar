import { ReaderCloseButton } from "@/components/ReaderSheet";

export default function PaperSheetLoading() {
  return (
    <div aria-busy="true" aria-label="Loading paper">
      <div className="reader-bar">
        <ReaderCloseButton home="/papers" />
      </div>
      <div className="detail-shell reader-skeleton">
        <div className="skeleton" />
        <div className="skeleton" />
        <div className="skeleton" />
        <div className="skeleton" />
      </div>
    </div>
  );
}
