import { ReaderCloseButton } from "@/components/ReaderSheet";

export default function PaperSheetLoading() {
  return (
    <div aria-busy="true">
      <div className="reader-bar">
        <ReaderCloseButton home="/en/papers" />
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
