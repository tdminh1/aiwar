import type { ReactNode } from "react";
import { PapersShell } from "@/components/PapersShell";

export default function EnglishPapersLayout({ children, modal }: { children: ReactNode; modal: ReactNode }) {
  return <PapersShell modal={modal}>{children}</PapersShell>;
}
