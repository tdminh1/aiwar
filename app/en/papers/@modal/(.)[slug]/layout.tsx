import type { ReactNode } from "react";
import { ReaderSheet } from "@/components/ReaderSheet";

export default function PaperSheetLayout({ children }: { children: ReactNode }) {
  return <ReaderSheet label="Paper">{children}</ReaderSheet>;
}
