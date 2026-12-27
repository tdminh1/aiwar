import type { ReactNode } from "react";
import { LocaleProvider } from "@/components/LocaleProvider";
import { PublicTopbar } from "@/components/PublicTopbar";

export default function DigestLayout({ children }: { children: ReactNode }) {
  return (
    <LocaleProvider locale="vi">
      <PublicTopbar />
      {children}
    </LocaleProvider>
  );
}
