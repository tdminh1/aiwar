import type { ReactNode } from "react";
import { ReaderSheet } from "@/components/ReaderSheet";
import { translator } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";

export default async function ArticleSheetLayout({ children }: { children: ReactNode }) {
  return <ReaderSheet label={translator(await getLocale())("Bài viết", "Article")}>{children}</ReaderSheet>;
}
