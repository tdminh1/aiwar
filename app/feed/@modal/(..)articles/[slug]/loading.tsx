import { ReaderCloseButton } from "@/components/ReaderSheet";

export default function ArticleSheetLoading() {
  return (
    <div aria-busy="true" aria-label="Loading article">
      <div className="reader-bar">
        <ReaderCloseButton />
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
