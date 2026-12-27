import { ReaderCloseButton } from "@/components/ReaderSheet";

export default function ArticleSheetLoading() {
  return (
    <div aria-busy="true">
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
