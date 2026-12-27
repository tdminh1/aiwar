import type { ReactNode } from "react";
import { LocaleProvider } from "@/components/LocaleProvider";
import { PapersShell } from "@/components/PapersShell";

export default function PapersLayout({ children, modal }: { children: ReactNode; modal: ReactNode }) {
  return (
    <LocaleProvider locale="vi">
      <PapersShell modal={modal}>{children}</PapersShell>
    </LocaleProvider>
  );
}
