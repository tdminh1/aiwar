import type { ReactNode } from "react";
import { ReaderSheet } from "@/components/ReaderSheet";

export default function ArticleSheetLayout({ children }: { children: ReactNode }) {
  return <ReaderSheet>{children}</ReaderSheet>;
}
